require('dotenv').config();
const crypto = require('node:crypto');
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const nodemailer = require('nodemailer');
const { User, Room, BlogPost } = require('./models');
const { isUnderPriceRangeBudget } = require('./priceRange');
const {
  clearSessionCookie,
  createSessionToken,
  readSessionEmail,
  serializeSessionCookie,
} = require('./authSession');
const {
  getNearbyRestaurants,
  resolveRestaurantImage,
  savePhotoToCache,
  fetchGoogleMapsPlacePhoto,
  getPhotoCacheMap,
} = require('./mapsService');
const { getGroupBudget, getGroupRestrictions, rankRestaurants } = require('./analytics');
const { explainTopPicks, interpretDiningRequest } = require('./aiService');
const { predictRestaurantRatings } = require('./mlRatingService');
const {
  completeVotingIfEveryoneSubmitted,
  finalizeExpiredVoting,
  getUpdatedVoteCount,
  getUnreadyMembers,
  isDeadlineReached,
} = require('./roomVoting');

if (process.env.NODE_ENV === 'production' && !process.env.SESSION_SECRET) {
  throw new Error('SESSION_SECRET must be set in production.');
}
if (process.env.NODE_ENV === 'production' && !process.env.FRONTEND_ORIGIN) {
  throw new Error('FRONTEND_ORIGIN must be set in production.');
}

const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const FRONTEND_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  ...(process.env.FRONTEND_ORIGIN || '').split(','),
]
  .map((origin) => origin.trim())
  .filter(Boolean);

const app = express();
app.use(cors({ origin: FRONTEND_ORIGINS, credentials: true }));
app.use(express.json());

function setSessionCookie(res, email) {
  const token = createSessionToken(email, SESSION_SECRET);
  res.setHeader('Set-Cookie', serializeSessionCookie(token, IS_PRODUCTION));
}

function findRoomMember(room, { name, email }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanName = String(name || '').trim().toLowerCase();
  return room.members.find(
    (member) =>
      (cleanEmail && member.email && member.email.toLowerCase() === cleanEmail) ||
      (cleanName && member.name.toLowerCase() === cleanName)
  );
}

function serializeRoom(room) {
  const result = room.toObject({ flattenMaps: true });
  const resultsAvailable =
    result.votingStatus === 'completed' && ['matched', 'official'].includes(result.status);

  result.members = result.members.map((member) => {
    const { voteChoices, ...publicMember } = member;
    return {
      ...publicMember,
      voteProgress: Object.keys(voteChoices || {}).length,
    };
  });

  if (!resultsAvailable) {
    result.votes = {};
    result.topMatches = [];
    result.aiSummary = '';
  }
  result.voterChoices = {};
  return result;
}

function sameStringArray(left, right) {
  const a = Array.isArray(left) ? left.map(String) : [];
  const b = Array.isArray(right) ? right.map(String) : [];
  return a.length === b.length && a.every((value, index) => value === b[index]);
}

// Default quick-demo credentials (bypasses Gmail OTP verification)
// Default accounts: Demo User + Site Admin (Maintainer) + Restaurant Owner Admins
const DEMO_USER = {
  name: 'User',
  email: 'user@gmail.com',
  password: '1234',
  role: 'user',
};

const SEEDED_STAFF_ACCOUNTS = [
  {
    name: 'CraveMatch Admin',
    email: 'admin@gmail.com',
    password: 'Admin1234!',
    role: 'admin',
    managedRestaurant: '',
  },
  {
    name: 'The Nook Owner',
    email: 'thenook.digos@gmail.com',
    password: 'Owner1234!',
    role: 'restaurant_owner',
    managedRestaurant: 'The Nook, Digos City',
  },
  {
    name: 'American Backyard Owner',
    email: 'americanbackyard.digos@gmail.com',
    password: 'Owner1234!',
    role: 'restaurant_owner',
    managedRestaurant: 'The American Backyard, Digos City',
  },
  {
    name: 'Kanto Ramen Owner',
    email: 'kantoramen.digos@gmail.com',
    password: 'Owner1234!',
    role: 'restaurant_owner',
    managedRestaurant: 'Kanto Ramen & Gyoza House',
  },
];

async function ensureDefaultDemoAccount() {
  try {
    const existing = await User.findOne({ email: DEMO_USER.email });
    if (!existing) {
      const hashedPassword = await bcrypt.hash(DEMO_USER.password, 10);
      await User.create({
        name: DEMO_USER.name,
        email: DEMO_USER.email,
        password: hashedPassword,
        role: 'user',
      });
    }

    for (const acc of SEEDED_STAFF_ACCOUNTS) {
      const found = await User.findOne({ email: acc.email });
      if (!found) {
        const hashedPassword = await bcrypt.hash(acc.password, 10);
        await User.create({
          name: acc.name,
          email: acc.email,
          password: hashedPassword,
          role: acc.role,
          managedRestaurant: acc.managedRestaurant,
        });
      }
    }

    const postCount = await BlogPost.countDocuments();
    if (postCount === 0) {
      await BlogPost.insertMany([
        {
          title: 'New Study Corner & Creamy Chicken Pesto Pasta at The Nook',
          subtitle: 'Updated barkada platters & iced espresso menu on Quezon Avenue',
          content:
            'We just refreshed our afternoon study and barkada menu at The Nook, Digos City! Stop by Quezon Avenue for our signature Creamy Chicken Pesto Pasta, Brown Sugar Iced Latte, and shareable buffalo wings—all priced to fit student and group budgets under ₱250.',
          restaurantName: 'The Nook, Digos City',
          restaurantLocation: 'Quezon Avenue, Digos City',
          priceRange: '₱150 – ₱350',
          coverImage: resolveRestaurantImage(
            'The Nook, Digos City',
            'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=900&q=80'
          ),
          highlightTip: 'Owner Tip: Ask for our Barkada Pasta + Iced Coffee bundle from 2 PM to 6 PM.',
          authorName: 'The Nook Owner',
          authorEmail: 'thenook.digos@gmail.com',
          authorRole: 'restaurant_owner',
        },
        {
          title: 'Weekend Hickory Baby Back Ribs & Loaded Fries Feast',
          subtitle: 'Fresh off the grill at The American Backyard on Rizal Avenue',
          content:
            'Planning a group dinner in Digos City? Our slow-smoked Hickory Baby Back Ribs Platter and Double Bacon Cheeseburgers are back on full weekend rotation. Create a CraveMatch lobby with your friends and vote us in for your next group hangout!',
          restaurantName: 'The American Backyard, Digos City',
          restaurantLocation: 'Rizal Avenue, Digos City',
          priceRange: '₱250 – ₱480',
          coverImage: resolveRestaurantImage(
            'The American Backyard',
            'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=900&q=80'
          ),
          highlightTip: 'Owner Tip: Our Hickory Ribs Platter easily feeds 3 to 4 people.',
          authorName: 'American Backyard Owner',
          authorEmail: 'americanbackyard.digos@gmail.com',
          authorRole: 'restaurant_owner',
        },
      ]);
      console.log('Seeded initial restaurant owner blog posts');
    }
  } catch (err) {
    console.error('Seed accounts/posts error:', err);
  }
}

// Connect to MongoDB (Make sure MONGO_URI is in your backend/.env file)
mongoose
  .connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/cravematch')
  .then(async () => {
    console.log('Connected to MongoDB');
    await ensureDefaultDemoAccount();
  })
  .catch((err) => console.error('MongoDB connection error:', err));

// Strict Google Gmail format rules (6-30 chars, no leading/trailing/consecutive dots)
function isStrictGmailFormat(email) {
  const cleaned = String(email || '').trim().toLowerCase();
  if (!cleaned.endsWith('@gmail.com')) return false;
  const local = cleaned.slice(0, -10);
  if (local.length < 6 || local.length > 30) return false;
  if (local.startsWith('.') || local.endsWith('.') || local.includes('..')) return false;
  return /^[a-z0-9.]+$/.test(local);
}

// In-memory store for 6-digit Gmail OTP codes (expires in 10 minutes)
const pendingGmailOtps = new Map();

// STEP 1: SEND 6-DIGIT VERIFICATION CODE TO REAL GMAIL INBOX
app.post('/api/auth/send-gmail-code', async (req, res) => {
  try {
    const cleanName = String(req.body.name || '').trim();
    const cleanEmail = String(req.body.email || '').trim().toLowerCase();

    if (!cleanName || cleanName.length < 2) {
      return res.status(400).json({ message: 'Please enter a valid username (at least 2 characters).' });
    }

    if (!isStrictGmailFormat(cleanEmail)) {
      return res.status(400).json({
        message: 'Please enter a valid @gmail.com address (6–30 characters before @gmail.com).',
      });
    }

    // Check unique username (case-insensitive)
    const escapedName = cleanName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const takenUsername = await User.findOne({
      name: { $regex: new RegExp(`^${escapedName}$`, 'i') },
    });
    if (takenUsername) {
      return res.status(400).json({
        message: `Username "${cleanName}" is already taken. Please choose a new unique username.`,
      });
    }

    // Check existing Gmail
    const existingEmail = await User.findOne({ email: cleanEmail });
    if (existingEmail) {
      return res.status(400).json({ message: 'This Gmail address is already registered.' });
    }

    const code = String(Math.floor(100000 + Math.random() * 900000));
    pendingGmailOtps.set(cleanEmail, {
      code,
      expiresAt: Date.now() + 10 * 60 * 1000,
    });

    if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) {
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.GMAIL_USER,
          pass: process.env.GMAIL_APP_PASSWORD,
        },
      });

      await transporter.sendMail({
        from: `"CraveMatch" <${process.env.GMAIL_USER}>`,
        to: cleanEmail,
        subject: 'CraveMatch — Your Real Gmail Verification Code',
        text: `Hi ${cleanName},\n\nYour CraveMatch verification code is: ${code}\n\nThis code expires in 10 minutes.`,
      });

      return res.json({
        sent: true,
        message: `Verification code sent to ${cleanEmail}. Check your Gmail inbox!`,
      });
    }

    // Fallback when GMAIL_USER / GMAIL_APP_PASSWORD are not yet configured in .env
    console.log(`[CraveMatch Gmail OTP] Code for ${cleanEmail}: ${code}`);
    return res.json({
      sent: true,
      devMode: true,
      message: `Verification code generated for ${cleanEmail}. (Check backend console or configure GMAIL_USER in .env)`,
    });
  } catch (err) {
    console.error('Send Gmail OTP error:', err);
    res.status(500).json({ message: 'Could not send verification code to that Gmail address.' });
  }
});

// STEP 2: SIGN UP ROUTE (REQUIRES VERIFIED GMAIL CODE + UNIQUE USERNAME)
app.post('/api/auth/signup', async (req, res) => {
  try {
    const cleanName = String(req.body.name || '').trim();
    const cleanEmail = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const verificationCode = String(req.body.verificationCode || '').trim();

    if (!cleanName || !cleanEmail || !password) {
      return res.status(400).json({ message: 'Full name, Gmail address, and password are required.' });
    }

    if (!isStrictGmailFormat(cleanEmail)) {
      return res.status(400).json({
        message: 'Only real @gmail.com addresses are allowed.',
      });
    }

    if (password.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters long.' });
    }

    // Verify 6-digit Gmail OTP so fake/made-up Gmail accounts cannot register
    const record = pendingGmailOtps.get(cleanEmail);
    if (!record || Date.now() > record.expiresAt) {
      return res.status(400).json({
        message: 'Please click "Send Verification Code" and verify your real Gmail inbox first.',
      });
    }
    if (record.code !== verificationCode) {
      return res.status(400).json({
        message: 'Invalid verification code. Please check your Gmail inbox and try again.',
      });
    }

    // Enforce unique username (case-insensitive)
    const escapedName = cleanName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const existingUsername = await User.findOne({
      name: { $regex: new RegExp(`^${escapedName}$`, 'i') },
    });
    if (existingUsername) {
      return res.status(400).json({
        message: `Username "${cleanName}" is already taken. Must be a new unique username.`,
      });
    }

    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
      return res.status(400).json({ message: 'Email is already registered.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = await User.create({
      name: cleanName,
      email: cleanEmail,
      password: hashedPassword,
    });

    pendingGmailOtps.delete(cleanEmail);
    setSessionCookie(res, newUser.email);

    res.status(201).json({
      id: newUser._id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role || 'user',
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ message: 'That username or Gmail is already taken.' });
    }
    res.status(500).json({ message: 'Server error during sign up.' });
  }
});

// LOG IN ROUTE (SUPPORTS BOTH DEFAULT DEMO "User" / "1234" AND REGISTERED @GMAIL.COM ACCOUNTS)
app.post('/api/auth/login', async (req, res) => {
  try {
    const identifier = String(req.body.email || '').trim().toLowerCase();
    const { password } = req.body;

    // Instant demo login: Username "User" (or "user@gmail.com") with password "1234"
    if (
      (identifier === DEMO_USER.name.toLowerCase() || identifier === DEMO_USER.email) &&
      String(password || '') === DEMO_USER.password
    ) {
      await ensureDefaultDemoAccount();
      const demoRecord = await User.findOne({ email: DEMO_USER.email });
      setSessionCookie(res, DEMO_USER.email);
      return res.json({
        id: demoRecord?._id || 'demo-user-id',
        name: DEMO_USER.name,
        email: DEMO_USER.email,
        role: DEMO_USER.role || 'user',
        managedRestaurant: DEMO_USER.managedRestaurant || '',
      });
    }

    if (!isStrictGmailFormat(identifier)) {
      return res.status(400).json({
        message: 'Please sign in with a valid @gmail.com address (or User / 1234).',
      });
    }

    const user = await User.findOne({ email: identifier });
    if (!user) {
      return res.status(400).json({ message: 'Invalid email or password.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid email or password.' });
    }

    setSessionCookie(res, user.email);
    res.json({
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role || 'user',
      managedRestaurant: user.managedRestaurant || '',
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: 'Server error during login.' });
  }
});

app.get('/api/auth/session', async (req, res) => {
  const email = readSessionEmail(req.headers.cookie, SESSION_SECRET);
  if (!email) return res.status(401).json({ message: 'Not signed in.' });

  try {
    const user = await User.findOne({ email });
    if (!user) {
      res.setHeader('Set-Cookie', clearSessionCookie(IS_PRODUCTION));
      return res.status(401).json({ message: 'Session is no longer valid.' });
    }

    return res.json({
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role || 'user',
      managedRestaurant: user.managedRestaurant || '',
    });
  } catch (err) {
    console.error('Session restore error:', err);
    return res.status(500).json({ message: 'Could not restore the login session.' });
  }
});

app.post('/api/auth/logout', (req, res) => {
  res.setHeader('Set-Cookie', clearSessionCookie(IS_PRODUCTION));
  res.json({ loggedOut: true });
});

// ==================== FEATURED BLOG POSTS (RESTAURANT OWNERS & ADMINS) ====================

// Public: Get all featured blog posts for the Home page
app.get('/api/posts', async (req, res) => {
  try {
    const posts = await BlogPost.find().sort({ createdAt: -1 }).limit(20);
    const hydrated = posts.map((p) => {
      const obj = p.toObject();
      obj.coverImage = resolveRestaurantImage(obj.restaurantName, obj.coverImage);
      return obj;
    });
    res.json(hydrated);
  } catch (err) {
    console.error('Fetch blog posts error:', err);
    res.status(500).json({ message: 'Server error loading featured blog posts.' });
  }
});

// Create a new blog post (restaurant_owner or admin)
app.post('/api/posts', async (req, res) => {
  try {
    const {
      authorEmail,
      title,
      subtitle,
      content,
      restaurantName,
      restaurantLocation,
      priceRange,
      coverImage,
      highlightTip,
    } = req.body;

    const cleanEmail = String(authorEmail || '').trim().toLowerCase();
    const author = await User.findOne({ email: cleanEmail });

    if (!author || !['admin', 'restaurant_owner'].includes(author.role)) {
      return res.status(403).json({
        message: 'Only verified restaurant owners or site admins can publish blog posts.',
      });
    }

    if (!String(title || '').trim() || !String(content || '').trim()) {
      return res.status(400).json({ message: 'Blog title and content are required.' });
    }

    // Restaurant owners post for their assigned restaurant; site admins can pick any restaurant
    const targetRestaurant =
      author.role === 'restaurant_owner' && author.managedRestaurant
        ? author.managedRestaurant
        : String(restaurantName || author.managedRestaurant || '').trim();

    if (!targetRestaurant) {
      return res.status(400).json({ message: 'Please specify the restaurant name for this post.' });
    }

    let resolvedCover = String(coverImage || '').trim();
    if (resolvedCover) {
      savePhotoToCache(targetRestaurant, resolvedCover);
      restaurantCache.clear();
    } else {
      resolvedCover =
        (await fetchGoogleMapsPlacePhoto(targetRestaurant, restaurantLocation || 'Davao del Sur')) ||
        resolveRestaurantImage(
          targetRestaurant,
          'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=80'
        );
    }

    const post = await BlogPost.create({
      title: String(title).trim(),
      subtitle: String(subtitle || '').trim(),
      content: String(content).trim(),
      restaurantName: targetRestaurant,
      restaurantLocation: String(restaurantLocation || 'Digos City, Davao del Sur').trim(),
      priceRange: String(priceRange || '₱150 – ₱350').trim(),
      coverImage: resolvedCover,
      highlightTip: String(highlightTip || '').trim(),
      authorId: String(author._id),
      authorName: author.name,
      authorEmail: author.email,
      authorRole: author.role,
    });

    res.status(201).json(post);
  } catch (err) {
    console.error('Create blog post error:', err);
    res.status(500).json({ message: 'Server error publishing blog post.' });
  }
});

// Update an existing blog post (owner of the post or site admin)
app.put('/api/posts/:id', async (req, res) => {
  try {
    const post = await BlogPost.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Blog post not found.' });

    const cleanEmail = String(req.body.authorEmail || '').trim().toLowerCase();
    const actor = await User.findOne({ email: cleanEmail });
    if (!actor || !['admin', 'restaurant_owner'].includes(actor.role)) {
      return res.status(403).json({ message: 'Unauthorized to edit this post.' });
    }
    if (actor.role !== 'admin' && post.authorEmail !== actor.email) {
      return res.status(403).json({ message: 'You can only edit your own restaurant blog posts.' });
    }

    const { title, subtitle, content, restaurantLocation, priceRange, coverImage, highlightTip } =
      req.body;
    if (title !== undefined) post.title = String(title).trim();
    if (subtitle !== undefined) post.subtitle = String(subtitle).trim();
    if (content !== undefined) post.content = String(content).trim();
    if (restaurantLocation !== undefined) post.restaurantLocation = String(restaurantLocation).trim();
    if (priceRange !== undefined) post.priceRange = String(priceRange).trim();
    if (highlightTip !== undefined) post.highlightTip = String(highlightTip).trim();
    if (coverImage !== undefined && String(coverImage).trim()) {
      post.coverImage = String(coverImage).trim();
      savePhotoToCache(post.restaurantName, post.coverImage);
      restaurantCache.clear();
    }

    await post.save();
    res.json(post);
  } catch (err) {
    console.error('Update blog post error:', err);
    res.status(500).json({ message: 'Server error updating blog post.' });
  }
});

// Delete a blog post (owner of the post or site admin)
app.delete('/api/posts/:id', async (req, res) => {
  try {
    const post = await BlogPost.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Blog post not found.' });

    const cleanEmail = String(req.query.email || req.body?.authorEmail || '').trim().toLowerCase();
    const actor = await User.findOne({ email: cleanEmail });
    if (!actor || !['admin', 'restaurant_owner'].includes(actor.role)) {
      return res.status(403).json({ message: 'Unauthorized to delete this post.' });
    }
    if (actor.role !== 'admin' && post.authorEmail !== actor.email) {
      return res.status(403).json({ message: 'You can only delete your own restaurant blog posts.' });
    }

    await BlogPost.deleteOne({ _id: post._id });
    res.json({ deleted: true });
  } catch (err) {
    console.error('Delete blog post error:', err);
    res.status(500).json({ message: 'Server error deleting blog post.' });
  }
});

// Site Admin: Create a Restaurant Owner or Admin account
app.post('/api/admin/accounts', async (req, res) => {
  try {
    const { adminEmail, name, email, password, role, managedRestaurant } = req.body;
    const actor = await User.findOne({ email: String(adminEmail || '').trim().toLowerCase() });
    if (!actor || actor.role !== 'admin') {
      return res.status(403).json({ message: 'Only site admins can provision owner/admin accounts.' });
    }

    const cleanName = String(name || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const targetRole = role === 'admin' ? 'admin' : 'restaurant_owner';

    if (!cleanName || !cleanEmail || !password || password.length < 6) {
      return res.status(400).json({ message: 'Name, Gmail, and password (6+ chars) are required.' });
    }

    const exists = await User.findOne({ $or: [{ email: cleanEmail }, { name: cleanEmail }] });
    if (exists) {
      return res.status(400).json({ message: 'An account with that email already exists.' });
    }

    const hashedPassword = await bcrypt.hash(String(password), 10);
    const created = await User.create({
      name: cleanName,
      email: cleanEmail,
      password: hashedPassword,
      role: targetRole,
      managedRestaurant: String(managedRestaurant || '').trim(),
    });

    res.status(201).json({
      id: created._id,
      name: created.name,
      email: created.email,
      role: created.role,
      managedRestaurant: created.managedRestaurant,
    });
  } catch (err) {
    console.error('Create staff account error:', err);
    res.status(500).json({ message: 'Server error creating account.' });
  }
});

// Admin / Restaurant Owner: Save real Google Maps photo URL or auto-fetch via Google Places API
app.post('/api/admin/restaurant-photo', async (req, res) => {
  try {
    const { actorEmail, restaurantName, googleMapsImageUrl, autoFetchGoogle } = req.body;
    const actor = await User.findOne({ email: String(actorEmail || '').trim().toLowerCase() });
    if (!actor || !['admin', 'restaurant_owner'].includes(actor.role)) {
      return res.status(403).json({ message: 'Only admins or restaurant owners can update restaurant photos.' });
    }

    const targetName =
      actor.role === 'restaurant_owner' && actor.managedRestaurant
        ? actor.managedRestaurant
        : String(restaurantName || '').trim();

    if (!targetName) {
      return res.status(400).json({ message: 'Restaurant name is required.' });
    }

    let finalUrl = String(googleMapsImageUrl || '').trim();
    if (!finalUrl && autoFetchGoogle) {
      finalUrl = await fetchGoogleMapsPlacePhoto(targetName, 'Davao del Sur, Philippines');
    }

    if (!finalUrl) {
      return res.status(400).json({
        message:
          'Provide a Google Maps image URL (right-click photo on Google Maps -> Copy image address) or set GOOGLE_MAPS_API_KEY in backend/.env.',
      });
    }

    savePhotoToCache(targetName, finalUrl);
    restaurantCache.clear();

    res.json({
      restaurantName: targetName,
      imageUrl: finalUrl,
      photoCache: getPhotoCacheMap(),
    });
  } catch (err) {
    console.error('Save restaurant photo error:', err);
    res.status(500).json({ message: 'Server error saving Google Maps photo.' });
  }
});

// Secure proxy for Google Places photos so API key is never exposed to the browser
app.get('/api/google-photo', async (req, res) => {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY || process.env.GOOGLE_PLACES_API_KEY;
  if (!apiKey) return res.status(404).send('GOOGLE_MAPS_API_KEY not configured');

  try {
    const { name, ref } = req.query;
    const targetUrl = name
      ? `https://places.googleapis.com/v1/${name}/media?maxWidthPx=900&key=${apiKey}`
      : `https://maps.googleapis.com/maps/api/place/photo?maxwidth=900&photo_reference=${encodeURIComponent(ref || '')}&key=${apiKey}`;

    const upstream = await fetch(targetUrl);
    if (!upstream.ok) return res.status(upstream.status).send('Photo unavailable');

    res.setHeader('Content-Type', upstream.headers.get('content-type') || 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    const buf = Buffer.from(await upstream.arrayBuffer());
    res.send(buf);
  } catch {
    res.status(502).send('Failed to fetch Google Maps photo');
  }
});

// In-memory TTL cache for restaurant lookups (60 seconds)
const restaurantCache = new Map();
const CACHE_TTL_MS = 60 * 1000;

// GET NEARBY RESTAURANTS (for Explore & Rate Spots)
app.get('/api/restaurants', async (req, res) => {
  try {
    const radiusKm = req.query.radiusKm ? Number(req.query.radiusKm) : 100;
    const query = req.query.q || '';
    const limit = req.query.limit ? Number(req.query.limit) : 200;

    const cacheKey = `${radiusKm}:${query}:${limit}`;
    const cached = restaurantCache.get(cacheKey);
    if (cached && Date.now() < cached.expiresAt) {
      return res.json(cached.data);
    }

    const restaurants = await getNearbyRestaurants({ radiusKm, query });
    const sliced = restaurants.slice(0, limit);

    restaurantCache.set(cacheKey, {
      data: sliced,
      expiresAt: Date.now() + CACHE_TTL_MS,
    });

    res.json(sliced);
  } catch (err) {
    console.error('Fetch restaurants error:', err);
    res.status(500).json({ message: 'Server error loading restaurants.' });
  }
});

// AI FINDER CHATBOT SEARCH
app.post('/api/ai-finder/search', async (req, res) => {
  const message = String((req.body && req.body.message) || '').trim();

  if (!message) {
    return res.status(400).json({ message: 'Please describe what you are looking for.' });
  }

  if (message.length > 1000) {
    return res.status(400).json({ message: 'Please keep your request under 1000 characters.' });
  }

  const rawPreviousPreferences = req.body && req.body.previousPreferences;
  const previousPreferences =
    rawPreviousPreferences &&
    typeof rawPreviousPreferences === 'object' &&
    !Array.isArray(rawPreviousPreferences)
      ? rawPreviousPreferences
      : {};

  try {
    const interpretation = await interpretDiningRequest(message, previousPreferences);
    if (interpretation.intent === 'greeting') {
      return res.json({
        preferences: previousPreferences,
        restaurants: [],
        reply:
          'Hey! I’m here to help you find a great place to eat. Tell me what you’re craving, your budget or location, or anything you need to avoid.',
      });
    }

    if (interpretation.intent === 'out_of_scope') {
      return res.json({
        preferences: previousPreferences,
        restaurants: [],
        reply:
          'That’s outside what I can help with. I can help find restaurants and work with your location, budget, cuisine preferences, or foods to avoid.',
      });
    }

    const preferences = interpretation.preferences;

    // Pass live location/craving query to mapsService so smaller towns (e.g., Sta. Cruz) are fetched
    const liveQuery =
      [preferences.location, ...(preferences.wants || [])]
        .filter(Boolean)
        .join(' ')
        .trim() || message;

    const restaurants = await getNearbyRestaurants({ radiusKm: 100, query: liveQuery });

    const normalizeLoc = (str) =>
      String(str || '')
        .toLowerCase()
        .replace(/\bsta\.?\b/g, 'santa')
        .replace(/[^a-z0-9\s]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

    const targetLoc = normalizeLoc(preferences.location);

    // Filter 1: Location + Budget + Allergen/Avoids
    const baseMatches = restaurants.filter((restaurant) => {
      const locationText = normalizeLoc(`${restaurant.name || ''} ${restaurant.location || ''}`);

      if (targetLoc && !locationText.includes(targetLoc)) {
        return false;
      }

      if (
        preferences.maxBudget !== null &&
        preferences.maxBudget !== undefined &&
        !isUnderPriceRangeBudget(restaurant.priceRange, preferences.maxBudget)
      ) {
        return false;
      }

      const ingredients = (restaurant.contains || []).map((item) =>
        String(item).toLowerCase()
      );

      if (
        (preferences.avoids || []).some((avoid) =>
          ingredients.includes(String(avoid).toLowerCase())
        )
      ) {
        return false;
      }

      return true;
    });

    // Filter 2: Keyword / craving match (ignore generic filler words)
    const genericWords = new Set([
      'restaurant',
      'restaurants',
      'food',
      'eat',
      'place',
      'places',
      'premier',
      'best',
      'good',
    ]);
    const meaningfulWants = (preferences.wants || []).filter(
      (w) => !genericWords.has(String(w).toLowerCase().trim())
    );

    let matches = baseMatches;
    if (meaningfulWants.length > 0) {
      const wantMatches = baseMatches.filter((restaurant) => {
        const searchableText = [
          restaurant.name,
          restaurant.cuisine,
          restaurant.about,
          ...(restaurant.menuTags || []),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();

        return meaningfulWants.some((want) =>
          searchableText.includes(String(want).toLowerCase())
        );
      });

      if (wantMatches.length > 0) {
        matches = wantMatches;
      }
    }

    const results = matches
      .sort((a, b) => (b.rating || 0) - (a.rating || 0))
      .slice(0, 10);

    return res.json({
      preferences,
      restaurants: results,
      reply: results.length
        ? `I found ${results.length} restaurant option(s) matching your request.`
        : 'I could not find a match for all those preferences. You could adjust the location or budget; your avoid list remains in effect.',
    });
  } catch (error) {
    console.error('AI Finder search error:', error);
    return res.status(502).json({
      message: 'AI Finder could not process your request. Check the backend log for details.',
    });
  }
});

// CREATE ROOM ROUTE (SUPPORTS FRESH LOBBY OR REMATCH WITH EXISTING GROUP)
app.post('/api/rooms/create', async (req, res) => {
  try {
    let code;
    let exists = true;

    while (exists) {
      code = Math.random().toString(36).substring(2, 8).toUpperCase();
      exists = await Room.findOne({ code });
    }

    const hostName = (req.body.host || 'Host').trim();
    const hostEmail = (req.body.email || '').trim().toLowerCase();
    const incomingMembers = Array.isArray(req.body.members) ? req.body.members : [];
    const location = String(req.body.location || '').trim();

    let initialMembers = [];

    if (incomingMembers.length > 0) {
      const seen = new Set();
      initialMembers = incomingMembers
        .filter((m) => m && (m.email || m.name))
        .map((m) => {
          const cleanEmail = String(m.email || '').trim().toLowerCase();
          const cleanName = String(m.name || '').trim();
          const isHostMember =
            (hostEmail && cleanEmail === hostEmail) ||
            cleanName.toLowerCase() === hostName.toLowerCase();

          return {
            name: cleanName,
            email: cleanEmail,
            budget: String(m.budget || ''),
            wantsToTry: Array.isArray(m.wantsToTry) ? m.wantsToTry : [],
            cannotEat: Array.isArray(m.cannotEat) ? m.cannotEat : [],
            isHost: isHostMember,
            isReady: false,
            voteStatus: 'pending',
          };
        })
        .filter((m) => {
          const key = m.email || m.name.toLowerCase();
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        });
    }

    // Ensure the creator is always in the room as host
    const hasHost = initialMembers.some(
      (m) =>
        (hostEmail && m.email === hostEmail) ||
        m.name.toLowerCase() === hostName.toLowerCase()
    );
    if (!hasHost) {
      initialMembers.unshift({
        name: hostName,
        email: hostEmail,
        budget: '',
        cannotEat: [],
        isHost: true,
        isReady: false,
        voteStatus: 'pending',
      });
    }

    const newRoom = await Room.create({
      code,
      host: hostName,
      location,
      members: initialMembers,
    });

    res.status(201).json(serializeRoom(newRoom));
  } catch (err) {
    console.error('Create room error:', err);
    res.status(500).json({ message: 'Server error creating room.' });
  }
});

// SEARCH ROOM
app.get('/api/rooms/:code', async (req, res) => {
  try {
    const code = req.params.code.toUpperCase().trim();
    const room = await Room.findOne({ code });

    if (!room) {
      return res.status(404).json({ message: 'Room not found.' });
    }

    res.json(serializeRoom(room));
  } catch (err) {
    res.status(500).json({ message: 'Server error finding room.' });
  }
});

// JOIN A ROOM OR INVITE A MEMBER (ALLOWS EXISTING MEMBERS TO REJOIN FINISHED LOBBIES)
app.post('/api/rooms/:code/join', async (req, res) => {
  try {
    const code = req.params.code.toUpperCase().trim();
    const room = await Room.findOne({ code });

    if (!room) {
      return res.status(404).json({ message: 'Room not found.' });
    }

    const rawIdentifier = String(req.body.email || '').trim().toLowerCase();
    const cleanedEmail =
      rawIdentifier === DEMO_USER.name.toLowerCase() ? DEMO_USER.email : rawIdentifier;

    // 1. Allow the default demo account or valid @gmail.com addresses
    if (cleanedEmail !== DEMO_USER.email && !isStrictGmailFormat(cleanedEmail)) {
      return res.status(400).json({
        message: 'Only registered @gmail.com accounts can be added to the lobby.',
      });
    }

    if (cleanedEmail === DEMO_USER.email) {
      await ensureDefaultDemoAccount();
    }

    // 2. Verify this account exists in MongoDB
    const registeredUser = await User.findOne({ email: cleanedEmail });
    if (!registeredUser) {
      return res.status(404).json({
        message: 'No registered CraveMatch account found with that Gmail address.',
      });
    }

    // 3. Check if this registered user is already a member of the lobby
    const existingMember = room.members.find(
      (m) =>
        (m.email && m.email.toLowerCase() === registeredUser.email.toLowerCase()) ||
        m.name.toLowerCase() === registeredUser.name.toLowerCase()
    );

    // 4. Only block brand-new members once voting is completed or an official spot is chosen
    if (!existingMember && (room.votingStatus === 'completed' || room.status === 'official')) {
      return res.status(409).json({ message: 'This lobby is closed to new members.' });
    }

    if (!existingMember) {
      room.members.push({
        name: registeredUser.name,
        email: registeredUser.email,
        budget: '',
        cannotEat: [],
        isHost: false,
        isReady: false,
        voteStatus: 'pending',
      });
      await room.save();
    } else {
      let updated = false;
      if (!existingMember.email) {
        existingMember.email = registeredUser.email;
        updated = true;
      }
      if (existingMember.name !== registeredUser.name) {
        existingMember.name = registeredUser.name;
        updated = true;
      }
      if (updated) await room.save();
    }

    res.json(serializeRoom(room));
  } catch (err) {
    console.error('Join room error:', err);
    res.status(500).json({ message: 'Server error adding member to room.' });
  }
});

// UPDATE ROOM DEADLINE & LOCATION SETTINGS
app.put('/api/rooms/:code/settings', async (req, res) => {
  try {
    const code = req.params.code.toUpperCase().trim();
    const { deadline, deadlineAt, location } = req.body;

    const room = await Room.findOne({ code });
    if (!room) {
      return res.status(404).json({ message: 'Room not found.' });
    }

    if (room.votingStatus === 'completed' || room.status === 'official') {
      return res.status(409).json({ message: 'This lobby is already closed.' });
    }
    if (location !== undefined && room.votingStatus !== 'setup') {
      return res.status(409).json({ message: 'Location cannot change after voting starts.' });
    }

    if (deadline !== undefined) room.deadline = deadline;
    if (deadlineAt !== undefined) {
      const parsedDeadline = new Date(deadlineAt);
      if (Number.isNaN(parsedDeadline.getTime())) {
        return res.status(400).json({ message: 'Please choose a valid voting deadline.' });
      }
      room.deadlineAt = parsedDeadline;
    }
    if (location !== undefined && room.location !== location) {
      room.location = location;
      room.members.forEach((member) => {
        member.isReady = false;
      });
    }

    await room.save();
    res.json(serializeRoom(room));
  } catch (err) {
    console.error('Update room settings error:', err);
    res.status(500).json({ message: 'Server error updating room settings.' });
  }
});

// UPDATE A MEMBER'S BUDGET AND CANNOT EAT LIST
app.put('/api/rooms/:code/preferences', async (req, res) => {
  try {
    const code = req.params.code.toUpperCase().trim();
    const { name, email, budget, wantsToTry, cannotEat, location } = req.body;

    const room = await Room.findOne({ code });
    if (!room) {
      return res.status(404).json({ message: 'Room not found.' });
    }

    if (room.votingStatus !== 'setup') {
      return res.status(409).json({ message: 'Preferences are locked after voting starts.' });
    }

    const member = findRoomMember(room, { name, email });

    if (!member) {
      return res.status(404).json({ message: 'Member not found in room.' });
    }

    let preferencesChanged = false;
    if (budget !== undefined && member.budget !== budget) {
      member.budget = budget;
      preferencesChanged = true;
    }
    if (wantsToTry !== undefined && !sameStringArray(member.wantsToTry, wantsToTry)) {
      member.wantsToTry = wantsToTry;
      preferencesChanged = true;
    }
    if (cannotEat !== undefined && !sameStringArray(member.cannotEat, cannotEat)) {
      member.cannotEat = cannotEat;
      preferencesChanged = true;
    }
    if (location !== undefined && room.location !== location) {
      room.location = location;
      room.members.forEach((roomMember) => {
        roomMember.isReady = false;
      });
    }
    if (preferencesChanged) member.isReady = false;

    await room.save();
    res.json(serializeRoom(room));
  } catch (err) {
    console.error('Save member preferences error:', err);
    res.status(500).json({ message: 'Server error saving preferences.' });
  }
});

// MARK A MEMBER READY OR NOT READY BEFORE VOTING
app.put('/api/rooms/:code/ready', async (req, res) => {
  try {
    const code = req.params.code.toUpperCase().trim();
    const { name, email, ready } = req.body;
    const room = await Room.findOne({ code });

    if (!room) return res.status(404).json({ message: 'Room not found.' });
    if (room.votingStatus !== 'setup') {
      return res.status(409).json({ message: 'Readiness is locked after voting starts.' });
    }
    if (typeof ready !== 'boolean') {
      return res.status(400).json({ message: 'Ready status must be true or false.' });
    }

    const member = findRoomMember(room, { name, email });
    if (!member) return res.status(404).json({ message: 'Member not found in room.' });

    member.isReady = ready;
    await room.save();
    res.json(serializeRoom(room));
  } catch (err) {
    console.error('Update readiness error:', err);
    res.status(500).json({ message: 'Server error updating readiness.' });
  }
});

// HOST STARTS VOTING; UNREADY MEMBERS REQUIRE AN EXPLICIT OVERRIDE
app.post('/api/rooms/:code/voting/start', async (req, res) => {
  try {
    const code = req.params.code.toUpperCase().trim();
    const { name, email, override = false, spotIds } = req.body;
    const room = await Room.findOne({ code });

    if (!room) return res.status(404).json({ message: 'Room not found.' });
    if (room.votingStatus !== 'setup') {
      return res.status(409).json({ message: 'Voting has already started or this lobby is closed.' });
    }
    if (isDeadlineReached(room.deadlineAt)) {
      return res.status(409).json({ message: 'The voting deadline has passed. Set a new deadline first.' });
    }

    const member = findRoomMember(room, { name, email });
    if (!member || !member.isHost) {
      return res.status(403).json({ message: 'Only the lobby host can start voting.' });
    }

    const unreadyMembers = getUnreadyMembers(room.members);
    if (unreadyMembers.length && override !== true) {
      return res.status(409).json({
        message: 'Some members are not ready. Confirm the override to start voting anyway.',
        unreadyMembers: unreadyMembers.map((unready) => unready.name),
      });
    }

    const cleanSpotIds = Array.isArray(spotIds)
      ? [...new Set(spotIds.map((id) => String(id).trim()).filter(Boolean))]
      : [];
    if (!cleanSpotIds.length || cleanSpotIds.length > 100) {
      return res.status(400).json({ message: 'Voting needs a valid restaurant list.' });
    }

    room.votingSpotIds = cleanSpotIds;
    room.votingStatus = 'voting';
    room.votingStartedAt = new Date();
    room.votingCompletedAt = null;
    room.status = 'active';
    room.votes = new Map();
    room.topMatches = [];
    room.aiSummary = '';
    room.members.forEach((roomMember) => {
      roomMember.voteStatus = 'pending';
      roomMember.voteChoices = new Map();
    });

    await room.save();
    res.json(serializeRoom(room));
  } catch (err) {
    console.error('Start voting error:', err);
    res.status(500).json({ message: 'Server error starting voting.' });
  }
});

// RECORD A SWIPE VOTE FOR A RESTAURANT IN THE ROOM
app.post('/api/rooms/:code/vote', async (req, res) => {
  try {
    const code = req.params.code.toUpperCase().trim();
    const { restaurantId, choice, name, email } = req.body;

    const room = await Room.findOne({ code });
    if (!room) {
      return res.status(404).json({ message: 'Room not found.' });
    }

    if (room.votingStatus !== 'voting') {
      return res.status(409).json({ message: 'Voting is not currently open.' });
    }
    if (isDeadlineReached(room.deadlineAt)) {
      finalizeExpiredVoting(room);
      await room.save();
      return res.status(409).json({ message: 'The voting deadline has passed.' });
    }
    if (!['yes', 'no'].includes(choice) || restaurantId === undefined) {
      return res.status(400).json({ message: 'Choose yes or no for a restaurant.' });
    }

    const member = findRoomMember(room, { name, email });
    if (!member) return res.status(404).json({ message: 'Member not found in room.' });
    if (member.voteStatus !== 'pending') {
      return res.status(409).json({ message: 'Your voting is already submitted.' });
    }

    const key = String(restaurantId);
    if (!room.votingSpotIds.includes(key)) {
      return res.status(400).json({ message: 'This restaurant is not in the active voting list.' });
    }

    const previousChoice = member.voteChoices.get(key);
    if (previousChoice === choice) {
      return res.status(409).json({ message: 'You already voted on this restaurant.' });
    }

    const currentCount = room.votes.get(key) || 0;
    room.votes.set(key, getUpdatedVoteCount(currentCount, previousChoice, choice));
    member.voteChoices.set(key, choice);
    await room.save();

    res.json(serializeRoom(room));
  } catch (err) {
    console.error('Vote error:', err);
    res.status(500).json({ message: 'Server error recording vote.' });
  }
});

// SUBMIT A MEMBER'S COMPLETED VOTE
app.post('/api/rooms/:code/vote/complete', async (req, res) => {
  try {
    const code = req.params.code.toUpperCase().trim();
    const { name, email } = req.body;
    const room = await Room.findOne({ code });

    if (!room) return res.status(404).json({ message: 'Room not found.' });
    if (room.votingStatus !== 'voting') {
      return res.status(409).json({ message: 'Voting is not currently open.' });
    }
    if (isDeadlineReached(room.deadlineAt)) {
      finalizeExpiredVoting(room);
      await room.save();
      return res.status(409).json({ message: 'The voting deadline has passed.' });
    }

    const member = findRoomMember(room, { name, email });
    if (!member) return res.status(404).json({ message: 'Member not found in room.' });
    if (member.voteStatus === 'submitted') {
      return res.json(serializeRoom(room));
    }
    if (member.voteChoices.size < room.votingSpotIds.length) {
      return res.status(409).json({ message: 'Vote on every restaurant before submitting.' });
    }

    member.voteStatus = 'submitted';
    completeVotingIfEveryoneSubmitted(room);
    await room.save();
    res.json(serializeRoom(room));
  } catch (err) {
    console.error('Complete vote error:', err);
    res.status(500).json({ message: 'Server error submitting votes.' });
  }
});

// COMPUTE RANKED RESULTS + GEMINI AI EXPLANATION
app.post('/api/rooms/:code/match', async (req, res) => {
  try {
    const code = req.params.code.toUpperCase().trim();
    const room = await Room.findOne({ code });

    if (!room) {
      return res.status(404).json({ message: 'Room not found.' });
    }

    const deadlineReached = isDeadlineReached(room.deadlineAt);
    if (room.votingStatus !== 'completed' && !finalizeExpiredVoting(room)) {
      return res.status(409).json({
        message:
          room.votingStatus === 'setup'
            ? 'Voting has not started yet.'
            : 'Results are available after everyone votes or the deadline passes.',
      });
    }
    if (deadlineReached && room.status !== 'official') {
      room.status = 'official';
      room.endedAt = new Date();
    }

    const restaurants = await getNearbyRestaurants({ radiusKm: 100 });
    const votesObj = Object.fromEntries(room.votes || new Map());

    let { groupBudget, restrictions, top } = rankRestaurants(restaurants, room.members, {
      radiusKm: 100,
      votes: votesObj,
      limit: 10,
    });

    // If strict constraints filtered everything out, relax budget/allergen filter so the group still gets ranked options
    if (top.length === 0) {
      const fallbackRanked = restaurants
        .map((r) => {
          const ratingPts = (r.rating || 0) * 10;
          const likePts = (votesObj[r.id] || 0) * 10;
          const locBonus =
            room.location && r.location.toLowerCase().includes(room.location.toLowerCase()) ? 8 : 0;
          return { ...r, score: Math.round(ratingPts + likePts + locBonus) };
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, 10);
      top = fallbackRanked;
      groupBudget = getGroupBudget(room.members);
      restrictions = getGroupRestrictions(room.members);
    }

    try {
      top = await predictRestaurantRatings(top);
    } catch (err) {
      console.warn('ML restaurant estimates unavailable; keeping existing ranking:', err.message);
    }

    // Normalize scores into clean match percentages (48% - 98%) for the UI leaderboard
    const maxRaw = Math.max(...top.map((t) => t.score), 1);
    const rankedWithMatch = top.map((spot, idx) => {
      const normalized = Math.min(98, Math.max(55, Math.round((spot.score / maxRaw) * 94) - idx * 2));
      return {
        ...spot,
        matchScore: normalized,
      };
    });

    // Call Gemini AI service (with automatic fallback if GEMINI_API_KEY is missing/unavailable)
    const aiSummary = await explainTopPicks(rankedWithMatch.slice(0, 3), {
      groupBudget,
      restrictions,
    });

    if (room.status !== 'official') room.status = 'matched';
    room.topMatches = rankedWithMatch;
    room.aiSummary = aiSummary;
    await room.save();

    res.json({
      room: serializeRoom(room),
      groupBudget,
      restrictions,
      topMatches: rankedWithMatch,
      aiSummary,
    });
  } catch (err) {
    console.error('Match computation error:', err);
    res.status(500).json({ message: 'Server error computing matches.' });
  }
});

// LEAVE ROOM PERMANENTLY
app.post('/api/rooms/:code/leave', async (req, res) => {
  try {
    const code = req.params.code.toUpperCase().trim();
    const { name, email } = req.body;

    const room = await Room.findOne({ code });
    if (!room) {
      return res.status(404).json({ message: 'Room not found.' });
    }

    room.members = room.members.filter((m) => {
      const sameEmail = email && m.email && m.email.toLowerCase() === email.toLowerCase().trim();
      const sameName = name && m.name.toLowerCase() === name.toLowerCase().trim();
      return !(sameEmail || sameName);
    });

    if (room.members.length === 0) {
      await Room.deleteOne({ code });
      return res.json({ deleted: true });
    }

    completeVotingIfEveryoneSubmitted(room);
    await room.save();
    res.json(serializeRoom(room));
  } catch (err) {
    console.error('Leave room error', err);
    res.status(500).json({ message: 'Server error leaving room.' });
  }
});

// GET ALL ACTIVE ROOMS FOR THE LOGGED-IN USER
app.get('/api/my-rooms', async (req, res) => {
  try {
    const email = (req.query.email || '').trim().toLowerCase();
    const name = (req.query.name || '').trim().toLowerCase();

    if (!email && !name) {
      return res.json([]);
    }

    const allRooms = await Room.find().sort({ _id: -1 });
    const myRooms = allRooms
      .filter((room) =>
        room.members.some(
          (m) =>
            (email && m.email && m.email.toLowerCase() === email) ||
            (name && m.name && m.name.toLowerCase() === name)
        )
      )
      .map(serializeRoom);

    res.json(myRooms);
  } catch (err) {
    console.error('Fetch my rooms error:', err);
    res.status(500).json({ message: 'Server error loading your rooms.' });
  }
});

if (process.env.VERCEL !== '1') {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

module.exports = app;