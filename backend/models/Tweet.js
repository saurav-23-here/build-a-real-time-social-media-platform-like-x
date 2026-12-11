const mongoose = require('mongoose');

const replySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    content: { type: String, required: true, maxlength: 280 },
  },
  { timestamps: true }
);

const tweetSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    content: {
      type: String,
      default: '',
      maxlength: 280,
    },
    imageUrl: {
      type: String,
      default: '',
    },
    // Task 4: Audio Tweet fields
    audioUrl: {
      type: String,
      default: '',
    },
    audioDuration: {
      type: Number, // seconds (max 300)
      default: 0,
    },
    audioSize: {
      type: Number, // bytes (max 100 MB)
      default: 0,
    },
    isAudioTweet: {
      type: Boolean,
      default: false,
    },
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    retweets: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    replies: [replySchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Tweet', tweetSchema);
