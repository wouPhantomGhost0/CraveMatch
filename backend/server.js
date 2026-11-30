require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const { User, Room } = require('./models');
const { getNearbyRestaurants } = require('./mapsService');
const { getGroupBudget, getGroupRestrictions, rankRestaurants } = require('./analytics');
const { explainTopPicks } = require('./aiService');

const app = express();
app.use(cors());
app.use(express.json());

// Connect to MongoDB (Make sure MONGO_URI is in your backend/.env file)
mongoose
  .connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/cravematch')
  .then(() => console.log('Connected to MongoDB'))
  .catch((err) => console.error('MongoDB connection error:', err));

// SIGN UP ROUTE
app.post('/api/auth/signup', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'Email is already registered.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = await User.create({
      name,
      email,
      password: hashedPassword,
    });

    res.status(201).json({
      id: newUser._id,
      name: newUser.name,
      email: newUser.email,
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error during sign up.' });
  }
});

// LOG IN ROUTE
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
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

// GET NEARBY RESTAURANTS (for Explore & Rate Spots)
app.get('/api/restaurants', async (req, res) => {
  try {
    const radiusKm = req.query.radiusKm ? Number(req.query.radiusKm) : 10;
    const query = req.query.q || '';
    const restaurants = await getNearbyRestaurants({ radiusKm, query });
    res.json(restaurants);
  } catch (err) {
    console.error('Fetch restaurants error:', err);
    res.status(500).json({ message: 'Server error loading restaurants.' });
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

// JOIN A ROOM OR INVITE A MEMBER BY USERNAME OR EMAIL
app.post('/api/rooms/:code/join', async (req, res) => {
  try {
    const code = req.params.code.toUpperCase().trim();
    const room = await Room.findOne({ code });

    if (!room) {
      return res.status(404).json({ message: 'Room not found.' });
    }

    const rawInput = (req.body.name || req.body.email || '').trim();
    if (!rawInput) {
      return res.status(400).json({ message: 'Please enter a name or email' });
    }

    const isEmail = rawInput.includes('@');
    const memberEmail = (req.body.email || (isEmail ? rawInput : '')).trim().toLowerCase();
    const memberName = (req.body.name || (isEmail ? rawInput.split('@')[0] : rawInput)).trim();

    const existingMember = room.members.find(
      (m) =>
        (memberEmail && m.email.toLowerCase() === memberEmail) ||
        m.name.toLowerCase() === memberName.toLowerCase()
    );

    if (!existingMember) {
      room.members.push({
        name: memberName,
        email: memberEmail,
        budget: '',
        cannotEat: [],
        isHost: false,
      });
      await room.save();
    } else {
      let updated = false;
      if (memberEmail && !existingMember.email) {
        existingMember.email = memberEmail;
        updated = true;
      }
      if (req.body.name && existingMember.name !== memberName) {
        existingMember.name = memberName;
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

    const restaurants = await getNearbyRestaurants({ radiusKm: 10 });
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
      radiusKm: 10,
      votes: votesObj,
      limit: 5,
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
        .slice(0, 5);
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