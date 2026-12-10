require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const nodemailer = require('nodemailer');
const { User, Room } = require('./models');
const { getNearbyRestaurants } = require('./mapsService');
const { getGroupBudget, getGroupRestrictions, rankRestaurants } = require('./analytics');
const { explainTopPicks, interpretDiningRequest } = require('./aiService');

const app = express();
app.use(cors());
app.use(express.json());

// Default quick-demo credentials (bypasses Gmail OTP verification)
const DEMO_USER = {
  name: 'User',
  email: 'user@gmail.com',
  password: '1234',
};

async function ensureDefaultDemoAccount() {
  try {
    const existing = await User.findOne({ email: DEMO_USER.email });
    if (!existing) {
      const hashedPassword = await bcrypt.hash(DEMO_USER.password, 10);
      await User.create({
        name: DEMO_USER.name,
        email: DEMO_USER.email,
        password: hashedPassword,
      });
      console.log('Seeded default demo account (User / 1234)');
    }
  } catch (err) {
    console.error('Demo account seed error:', err);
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

    res.status(201).json({
      id: newUser._id,
      name: newUser.name,
      email: newUser.email,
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
      return res.json({
        id: demoRecord?._id || 'demo-user-id',
        name: DEMO_USER.name,
        email: DEMO_USER.email,
      });
    }
ts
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

    res.json({
      id: user._id,
      name: user.name,
      email: user.email,
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error during login.' });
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

  try {
    const rawPreviousPreferences = req.body && req.body.previousPreferences;
    const previousPreferences =
      rawPreviousPreferences &&
      typeof rawPreviousPreferences === 'object' &&
      !Array.isArray(rawPreviousPreferences)
        ? rawPreviousPreferences
        : {};

    const preferences = await interpretDiningRequest(message, previousPreferences);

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
        Number(restaurant.avgPrice) > Number(preferences.maxBudget)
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

// CREATE ROOM ROUTE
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

    const newRoom = await Room.create({
      code,
      host: hostName,
      members: [
        {
          name: hostName,
          email: hostEmail,
          budget: '',
          cannotEat: [],
          isHost: true,
        },
      ],
    });

    res.status(201).json(newRoom);
  } catch (err) {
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

    res.json(room);
  } catch (err) {
    res.status(500).json({ message: 'Server error finding room.' });
  }
});

// JOIN A ROOM OR INVITE A MEMBER (ALLOWS DEMO USER + STRICTLY REGISTERED @GMAIL.COM ACCOUNTS)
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

    // 3. Prevent duplicate entries for the same registered user
    const existingMember = room.members.find(
      (m) =>
        (m.email && m.email.toLowerCase() === registeredUser.email.toLowerCase()) ||
        m.name.toLowerCase() === registeredUser.name.toLowerCase()
    );

    if (!existingMember) {
      room.members.push({
        name: registeredUser.name,
        email: registeredUser.email,
        budget: '',
        cannotEat: [],
        isHost: false,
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

    res.json(room);
  } catch (err) {
    console.error('Join room error:', err);
    res.status(500).json({ message: 'Server error adding member to room.' });
  }
});

// UPDATE ROOM DEADLINE & LOCATION SETTINGS
app.put('/api/rooms/:code/settings', async (req, res) => {
  try {
    const code = req.params.code.toUpperCase().trim();
    const { deadline, location } = req.body;

    const room = await Room.findOne({ code });
    if (!room) {
      return res.status(404).json({ message: 'Room not found.' });
    }

    if (deadline !== undefined) room.deadline = deadline;
    if (location !== undefined) room.location = location;

    await room.save();
    res.json(room);
  } catch (err) {
    res.status(500).json({ message: 'Server error updating room settings.' });
  }
});

// UPDATE A MEMBER'S BUDGET AND CANNOT EAT LIST
app.put('/api/rooms/:code/preferences', async (req, res) => {
  try {
    const code = req.params.code.toUpperCase().trim();
    const { name, email, budget, cannotEat, location } = req.body;

    const room = await Room.findOne({ code });
    if (!room) {
      return res.status(404).json({ message: 'Room not found.' });
    }

    const member = room.members.find(
      (m) =>
        (email && m.email.toLowerCase() === email.toLowerCase().trim()) ||
        (name && m.name.toLowerCase() === name.toLowerCase().trim())
    );

    if (!member) {
      return res.status(404).json({ message: 'Member not found in room.' });
    }

    if (budget !== undefined) member.budget = budget;
    if (cannotEat !== undefined) member.cannotEat = cannotEat;
    if (location !== undefined) room.location = location;

    await room.save();
    res.json(room);
  } catch (err) {
    res.status(500).json({ message: 'Server error saving preferences.' });
  }
});

// RECORD A SWIPE VOTE FOR A RESTAURANT IN THE ROOM
app.post('/api/rooms/:code/vote', async (req, res) => {
  try {
    const code = req.params.code.toUpperCase().trim();
    const { restaurantId, choice } = req.body;

    const room = await Room.findOne({ code });
    if (!room) {
      return res.status(404).json({ message: 'Room not found.' });
    }

    if (choice === 'yes' && restaurantId !== undefined) {
      const key = String(restaurantId);
      const currentCount = room.votes.get(key) || 0;
      room.votes.set(key, currentCount + 1);
      await room.save();
    }

    res.json(room);
  } catch (err) {
    console.error('Vote error:', err);
    res.status(500).json({ message: 'Server error recording vote.' });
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

    const restaurants = await getNearbyRestaurants({ radiusKm: 100 });
    const votesObj = Object.fromEntries(room.votes || new Map());

    // Merge any fresh client-side votes passed in the request body
    if (req.body && req.body.clientVotes) {
      Object.entries(req.body.clientVotes).forEach(([id, choice]) => {
        if (choice === 'yes' && !votesObj[id]) {
          votesObj[id] = 1;
        }
      });
    }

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

    room.status = 'matched';
    room.topMatches = rankedWithMatch;
    room.aiSummary = aiSummary;
    await room.save();

    res.json({
      room,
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

    await room.save();
    res.json(room);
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
    const myRooms = allRooms.filter((room) =>
      room.members.some(
        (m) =>
          (email && m.email && m.email.toLowerCase() === email) ||
          (name && m.name && m.name.toLowerCase() === name)
      )
    );

    res.json(myRooms);
  } catch (err) {
    console.error('Fetch my rooms error:', err);
    res.status(500).json({ message: 'Server error loading your rooms.' });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));