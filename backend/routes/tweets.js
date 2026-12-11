const express = require('express');
const fs = require('fs');
const Tweet = require('../models/Tweet');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const { audioUpload, imageUpload, MAX_AUDIO_BYTES } = require('../middleware/upload');
const { isWithinISTWindow } = require('../utils/timeWindow');
const { createAndDispatchOtp, verifyOtpCode } = require('../utils/otpService');

const router = express.Router();

// Helper: Check subscription tweet quota
function checkTweetQuota(user) {
  const limit = user.getTweetLimit();
  if (limit !== Infinity && user.tweetsPostedCount >= limit) {
    const planLabel = user.subscriptionPlan.toUpperCase();
    return {
      allowed: false,
      message: `Tweet limit reached for your ${planLabel} plan (${limit} tweet${limit === 1 ? '' : 's'}). Please upgrade your subscription to post more.`,
    };
  }
  return { allowed: true };
}

// GET /api/tweets - Get all tweets (supports ?search= or ?followingOnly=true)
router.get('/', protect, async (req, res) => {
  try {
    const { search, followingOnly } = req.query;
    const filter = {};

    if (followingOnly === 'true') {
      filter.author = { $in: [...req.user.following, req.user._id] };
    }

    if (search && search.trim()) {
      filter.content = { $regex: search.trim(), $options: 'i' };
    }

    const tweets = await Tweet.find(filter)
      .populate('author', 'name username avatar subscriptionPlan')
      .populate('replies.user', 'name username avatar subscriptionPlan')
      .sort({ createdAt: -1 })
      .limit(100);

    res.json({ tweets });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch tweets' });
  }
});

// POST /api/tweets - Create standard text/image tweet (enforces Task 1 subscription quota)
router.post('/', protect, imageUpload.single('image'), async (req, res) => {
  try {
    const quota = checkTweetQuota(req.user);
    if (!quota.allowed) {
      if (req.file) fs.unlink(req.file.path, () => {});
      return res.status(403).json({ message: quota.message, quotaExceeded: true });
    }

    const content = (req.body.content || '').trim();
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : (req.body.imageUrl || '');

    if (!content && !imageUrl) {
      return res.status(400).json({ message: 'Tweet content or image is required.' });
    }

    const tweet = await Tweet.create({
      author: req.user._id,
      content,
      imageUrl,
    });

    req.user.tweetsPostedCount += 1;
    await req.user.save();

    const populatedTweet = await Tweet.findById(tweet._id)
      .populate('author', 'name username avatar subscriptionPlan')
      .populate('replies.user', 'name username avatar subscriptionPlan');

    // Broadcast via Socket.IO (Triggers Task 5 Keyword Notifications on connected clients)
    const io = req.app.get('io');
    if (io) {
      io.emit('new_tweet', populatedTweet);
    }

    res.status(201).json({
      tweet: populatedTweet,
      tweetsPostedCount: req.user.tweetsPostedCount,
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to create tweet' });
  }
});

/**
 * Task 4: Audio Tweets
 * Step 1: POST /api/tweets/audio/send-otp
 * Validates 2:00 PM - 7:00 PM IST window & tweet quota, then sends Email OTP to registered email.
 */
router.post('/audio/send-otp', protect, async (req, res) => {
  try {
    const timeCheck = isWithinISTWindow(14, 0, 19, 0);
    if (!timeCheck.allowed) {
      return res.status(403).json({
        message: `Audio tweets can only be posted between 2:00 PM and 7:00 PM IST. Current time: ${timeCheck.currentIST}.`,
      });
    }

    const quota = checkTweetQuota(req.user);
    if (!quota.allowed) {
      return res.status(403).json({ message: quota.message, quotaExceeded: true });
    }

    const otpDispatch = await createAndDispatchOtp({
      identifier: String(req.user._id),
      targetContact: req.user.email,
      channel: 'email',
      purpose: 'audio-upload',
      purposeLabel: 'Audio Tweet Upload Verification',
    });

    res.json({
      maskedEmail: otpDispatch.maskedTarget,
      demoOtp: otpDispatch.demoOtp,
      message: `Verification OTP sent to your registered email (${otpDispatch.maskedTarget}).`,
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to send audio upload OTP' });
  }
});

/**
 * Task 4: Audio Tweets
 * Step 2: POST /api/tweets/audio
 * Enforces:
 * 1. Time window: 2:00 PM - 7:00 PM IST
 * 2. Subscription tweet quota
 * 3. Email OTP verification
 * 4. Max size <= 100 MB
 * 5. Max duration <= 5 minutes (300 seconds)
 */
router.post(
  '/audio',
  protect,
  (req, res, next) => {
    audioUpload.single('audio')(req, res, (err) => {
      if (err) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({ message: 'Audio file exceeds the maximum allowed size of 100 MB.' });
        }
        return res.status(400).json({ message: err.message || 'Audio upload error.' });
      }
      next();
    });
  },
  async (req, res) => {
    const cleanupFile = () => {
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlink(req.file.path, () => {});
      }
    };

    try {
      // 1. Check 2:00 PM - 7:00 PM IST time restriction
      const timeCheck = isWithinISTWindow(14, 0, 19, 0);
      if (!timeCheck.allowed) {
        cleanupFile();
        return res.status(403).json({
          message: `Audio tweets are restricted to 2:00 PM – 7:00 PM IST. Current time: ${timeCheck.currentIST}.`,
        });
      }

      // 2. Check subscription tweet quota
      const quota = checkTweetQuota(req.user);
      if (!quota.allowed) {
        cleanupFile();
        return res.status(403).json({ message: quota.message, quotaExceeded: true });
      }

      // 3. Verify Email OTP
      const { otp, content = '', clientDuration } = req.body;
      if (!otp) {
        cleanupFile();
        return res.status(400).json({ message: 'Email OTP verification code is required before uploading audio.' });
      }

      const otpCheck = await verifyOtpCode({
        identifier: String(req.user._id),
        purpose: 'audio-upload',
        code: otp,
      });

      if (!otpCheck.valid) {
        cleanupFile();
        return res.status(400).json({ message: otpCheck.message });
      }

      // 4. Check file presence & size <= 100 MB
      if (!req.file) {
        return res.status(400).json({ message: 'Please record or select an audio file to upload.' });
      }

      if (req.file.size > MAX_AUDIO_BYTES) {
        cleanupFile();
        return res.status(400).json({ message: 'Audio file exceeds the 100 MB limit.' });
      }

      // 5. Check audio duration <= 5 minutes (300 seconds)
      let durationSeconds = Number(clientDuration) || 0;
      try {
        const mm = await import('music-metadata');
        const metadata = await mm.parseFile(req.file.path);
        if (metadata?.format?.duration) {
          durationSeconds = metadata.format.duration;
        }
      } catch (_parseErr) {
        // Fallback to clientDuration if container metadata lacks duration header (e.g. streamed WebM)
      }

      if (durationSeconds > 300) {
        cleanupFile();
        return res.status(400).json({
          message: `Audio duration (${Math.round(durationSeconds)}s) exceeds the maximum limit of 5 minutes (300 seconds).`,
        });
      }

      const tweet = await Tweet.create({
        author: req.user._id,
        content: content.trim(),
        audioUrl: `/uploads/${req.file.filename}`,
        audioDuration: Math.round(durationSeconds),
        audioSize: req.file.size,
        isAudioTweet: true,
      });

      req.user.tweetsPostedCount += 1;
      await req.user.save();

      const populatedTweet = await Tweet.findById(tweet._id)
        .populate('author', 'name username avatar subscriptionPlan')
        .populate('replies.user', 'name username avatar subscriptionPlan');

      const io = req.app.get('io');
      if (io) {
        io.emit('new_tweet', populatedTweet);
      }

      res.status(201).json({
        tweet: populatedTweet,
        tweetsPostedCount: req.user.tweetsPostedCount,
        message: 'Audio tweet posted successfully!',
      });
    } catch (error) {
      cleanupFile();
      res.status(500).json({ message: error.message || 'Failed to upload audio tweet' });
    }
  }
);

// POST /api/tweets/:id/like
router.post('/:id/like', protect, async (req, res) => {
  try {
    const tweet = await Tweet.findById(req.params.id);
    if (!tweet) return res.status(404).json({ message: 'Tweet not found' });

    const idx = tweet.likes.indexOf(req.user._id);
    if (idx === -1) tweet.likes.push(req.user._id);
    else tweet.likes.splice(idx, 1);

    await tweet.save();
    res.json({ likes: tweet.likes });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update like' });
  }
});

// POST /api/tweets/:id/retweet
router.post('/:id/retweet', protect, async (req, res) => {
  try {
    const tweet = await Tweet.findById(req.params.id);
    if (!tweet) return res.status(404).json({ message: 'Tweet not found' });

    const idx = tweet.retweets.indexOf(req.user._id);
    if (idx === -1) tweet.retweets.push(req.user._id);
    else tweet.retweets.splice(idx, 1);

    await tweet.save();
    res.json({ retweets: tweet.retweets });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update retweet' });
  }
});

// POST /api/tweets/:id/reply
router.post('/:id/reply', protect, async (req, res) => {
  try {
    const content = (req.body.content || '').trim();
    if (!content) return res.status(400).json({ message: 'Reply content is required' });

    const tweet = await Tweet.findById(req.params.id);
    if (!tweet) return res.status(404).json({ message: 'Tweet not found' });

    tweet.replies.push({ user: req.user._id, content });
    await tweet.save();

    const populated = await Tweet.findById(tweet._id)
      .populate('author', 'name username avatar subscriptionPlan')
      .populate('replies.user', 'name username avatar subscriptionPlan');

    res.status(201).json({ tweet: populated });
  } catch (error) {
    res.status(500).json({ message: 'Failed to add reply' });
  }
});

// DELETE /api/tweets/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    const tweet = await Tweet.findById(req.params.id);
    if (!tweet) return res.status(404).json({ message: 'Tweet not found' });
    if (String(tweet.author) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only delete your own tweets' });
    }
    await Tweet.deleteOne({ _id: tweet._id });
    res.json({ message: 'Tweet deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete tweet' });
  }
});

module.exports = router;
