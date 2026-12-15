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
  role: {
    type: String,
    enum: ['user', 'restaurant_owner', 'admin'],
    default: 'user',
  },
  managedRestaurant: {
    type: String,
    trim: true,
    default: '',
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

const blogPostSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
  },
  subtitle: {
    type: String,
    trim: true,
    default: '',
  },
  content: {
    type: String,
    required: true,
    trim: true,
  },
  restaurantName: {
    type: String,
    required: true,
    trim: true,
  },
  restaurantLocation: {
    type: String,
    trim: true,
    default: 'Digos City, Davao del Sur',
  },
  priceRange: {
    type: String,
    trim: true,
    default: '₱150 – ₱350',
  },
  coverImage: {
    type: String,
    trim: true,
    default: '',
  },
  highlightTip: {
    type: String,
    trim: true,
    default: '',
  },
  authorId: {
    type: String,
    default: '',
  },
  authorName: {
    type: String,
    required: true,
    trim: true,
  },
  authorEmail: {
    type: String,
    lowercase: true,
    trim: true,
    default: '',
  },
  authorRole: {
    type: String,
    enum: ['restaurant_owner', 'admin'],
    default: 'restaurant_owner',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const BlogPost = mongoose.model('BlogPost', blogPostSchema);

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
    isReady: {
      type: Boolean,
      default: false,
    },
    voteStatus: {
      type: String,
      enum: ['pending', 'submitted', 'abstained'],
      default: 'pending',
    },
    voteChoices: {
      type: Map,
      of: String,
      default: {},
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
    default: 'active',
  },
  votingStatus: {
    type: String,
    enum: ['setup', 'voting', 'completed'],
    default: 'setup',
  },
  votingSpotIds: {
    type: [String],
    default: [],
  },
  votingStartedAt: {
    type: Date,
    default: null,
  },
  votingCompletedAt: {
    type: Date,
    default: null,
  },
  deadline: {
    type: String,
    default: 'Today, 5:00 P.M. GMT+8',
  },
  deadlineAt: {
    type: Date,
    default: () => new Date(Date.now() + 60 * 60 * 1000),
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

module.exports = { User, Room, BlogPost };