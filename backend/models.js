const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    unique: true,
    trim: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  password: {
    type: String,
    required: true,
  },
  dietaryPreferences: {
    type: [String],
    default: [],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const User = mongoose.model('User', userSchema);

const memberSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      lowercase: true,
      trim: true,
      default: '',
    },
    budget: {
      type: String,
      trim: true,
      default: '',
    },
    wantsToTry: {
      type: [String],
      default: [],
    },
    cannotEat: {
      type: [String],
      default: [],
    },
    isHost: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false }
);

const roomSchema = new mongoose.Schema({
  code: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
    trim: true,
  },
  host: {
    type: String,
    default: 'Host',
  },
  members: {
    type: [memberSchema],
    default: [],
  },
  status: {
    type: String,
    default: 'active', // 'active' (before deadline) | 'official' (locked at deadline)
  },
  deadline: {
    type: String,
    default: 'Today, 5:00 P.M. GMT+8',
  },
  deadlineAt: {
    type: Date,
    default: () => new Date(Date.now() + 60 * 60 * 1000), // Defaults to 1 hour from creation
  },
  endedAt: {
    type: Date,
    default: null,
  },
  location: {
    type: String,
    default: 'Digos City',
  },
  votes: {
    type: Map,
    of: Number,
    default: {},
  },
  voterChoices: {
    type: Map,
    of: mongoose.Schema.Types.Mixed,
    default: {},
  },
  topMatches: {
    type: [mongoose.Schema.Types.Mixed],
    default: [],
  },
  aiSummary: {
    type: String,
    default: '',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const Room = mongoose.model('Room', roomSchema);

module.exports = { User, Room };