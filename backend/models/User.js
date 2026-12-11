const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
    },
    username: {
      type: String,
      required: [true, 'Username is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      unique: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
    },
    bio: {
      type: String,
      default: 'Building on a Real-Time Social Media Platform Like X.',
      maxlength: 200,
    },
    avatar: {
      type: String,
      default: '',
    },
    followers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    following: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],

    // Task 1: Subscription & Tweet Quota Control
    subscriptionPlan: {
      type: String,
      enum: ['free', 'bronze', 'silver', 'gold'],
      default: 'free',
    },
    subscriptionExpiresAt: {
      type: Date,
      default: null,
    },
    tweetsPostedCount: {
      type: Number,
      default: 0,
    },

    // Task 2: Forgot Password Daily Rate Limit (YYYY-MM-DD in IST)
    lastPasswordResetDate: {
      type: String,
      default: null,
    },

    // Task 5: Keyword Browser Notifications Preference
    keywordNotificationsEnabled: {
      type: Boolean,
      default: true,
    },

    // Task 6: Multi-Language Preference
    preferredLanguage: {
      type: String,
      enum: ['en', 'es', 'hi', 'pt', 'zh', 'fr'],
      default: 'en',
    },
  },
  { timestamps: true }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

userSchema.methods.getTweetLimit = function () {
  const limits = {
    free: 1,
    bronze: 3,
    silver: 5,
    gold: Infinity,
  };
  return limits[this.subscriptionPlan] ?? 1;
};

module.exports = mongoose.model('User', userSchema);
