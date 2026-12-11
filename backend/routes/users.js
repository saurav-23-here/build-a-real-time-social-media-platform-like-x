const express = require('express');
const User = require('../models/User');
const Tweet = require('../models/Tweet');
const { protect } = require('../middleware/auth');
const { createAndDispatchOtp, verifyOtpCode } = require('../utils/otpService');

const router = express.Router();

const SUPPORTED_LANGUAGES = {
  en: 'English',
  es: 'Spanish',
  hi: 'Hindi',
  pt: 'Portuguese',
  zh: 'Chinese',
  fr: 'French',
};

// GET /api/users/suggestions
router.get('/suggestions', protect, async (req, res) => {
  try {
    const users = await User.find({ _id: { $ne: req.user._id } })
      .select('name username avatar bio subscriptionPlan followers')
      .limit(5);
    res.json({ users });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load user suggestions' });
  }
});

// GET /api/users/:username
router.get('/:username', protect, async (req, res) => {
  try {
    const user = await User.findOne({ username: req.params.username.toLowerCase() })
      .select('-password')
      .populate('followers', 'name username avatar')
      .populate('following', 'name username avatar');

    if (!user) return res.status(404).json({ message: 'User not found' });

    const tweets = await Tweet.find({ author: user._id })
      .populate('author', 'name username avatar subscriptionPlan')
      .populate('replies.user', 'name username avatar subscriptionPlan')
      .sort({ createdAt: -1 });

    res.json({
      profile: {
        ...user.toObject(),
        tweetLimit: user.getTweetLimit() === Infinity ? -1 : user.getTweetLimit(),
      },
      tweets,
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch user profile' });
  }
});

// POST /api/users/:id/follow
router.post('/:id/follow', protect, async (req, res) => {
  try {
    if (String(req.params.id) === String(req.user._id)) {
      return res.status(400).json({ message: 'You cannot follow yourself.' });
    }

    const targetUser = await User.findById(req.params.id);
    if (!targetUser) return res.status(404).json({ message: 'User not found' });

    const isFollowing = req.user.following.includes(targetUser._id);
    if (isFollowing) {
      req.user.following.pull(targetUser._id);
      targetUser.followers.pull(req.user._id);
    } else {
      req.user.following.push(targetUser._id);
      targetUser.followers.push(req.user._id);
    }

    await req.user.save();
    await targetUser.save();

    res.json({
      following: !isFollowing,
      followersCount: targetUser.followers.length,
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update follow status' });
  }
});

// PATCH /api/users/notifications/toggle (Task 5: Profile toggle for Keyword Browser Notifications)
router.patch('/notifications/toggle', protect, async (req, res) => {
  try {
    const { enabled } = req.body;
    req.user.keywordNotificationsEnabled = typeof enabled === 'boolean'
      ? enabled
      : !req.user.keywordNotificationsEnabled;

    await req.user.save();
    res.json({
      keywordNotificationsEnabled: req.user.keywordNotificationsEnabled,
      message: `Keyword notifications ${req.user.keywordNotificationsEnabled ? 'enabled' : 'disabled'}.`,
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update notification preference' });
  }
});

/**
 * Task 6: Multi-Language Switch with OTP Verification
 * - Supports: en (English), es (Spanish), hi (Hindi), pt (Portuguese), zh (Chinese), fr (French)
 * - French ('fr') => OTP sent to registered EMAIL address
 * - All other 5 languages => OTP sent to registered MOBILE number
 */
router.post('/language/request-otp', protect, async (req, res) => {
  try {
    const { targetLanguage } = req.body;
    if (!SUPPORTED_LANGUAGES[targetLanguage]) {
      return res.status(400).json({ message: 'Unsupported language selected.' });
    }

    const isFrench = targetLanguage === 'fr';
    const channel = isFrench ? 'email' : 'sms';
    const targetContact = isFrench ? req.user.email : req.user.phone;
    const langName = SUPPORTED_LANGUAGES[targetLanguage];

    const otpDispatch = await createAndDispatchOtp({
      identifier: String(req.user._id),
      targetContact,
      channel,
      purpose: 'language-switch',
      purposeLabel: `Language Switch to ${langName}`,
      meta: { targetLanguage },
    });

    res.json({
      channel,
      targetLanguage,
      languageName: langName,
      maskedTarget: otpDispatch.maskedTarget,
      demoOtp: otpDispatch.demoOtp,
      message: isFrench
        ? `French selected. Verification OTP sent to your registered email (${otpDispatch.maskedTarget}).`
        : `${langName} selected. Verification OTP sent to your registered mobile number (${otpDispatch.maskedTarget}).`,
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to send language verification OTP' });
  }
});

router.post('/language/verify-otp', protect, async (req, res) => {
  try {
    const { otp, targetLanguage } = req.body;
    if (!otp || !targetLanguage) {
      return res.status(400).json({ message: 'OTP and target language are required.' });
    }

    const check = await verifyOtpCode({
      identifier: String(req.user._id),
      purpose: 'language-switch',
      code: otp,
    });

    if (!check.valid) {
      return res.status(400).json({ message: check.message });
    }

    const confirmedLang = check.meta?.targetLanguage || targetLanguage;
    if (!SUPPORTED_LANGUAGES[confirmedLang]) {
      return res.status(400).json({ message: 'Invalid target language.' });
    }

    req.user.preferredLanguage = confirmedLang;
    await req.user.save();

    res.json({
      preferredLanguage: confirmedLang,
      languageName: SUPPORTED_LANGUAGES[confirmedLang],
      message: `Language switched to ${SUPPORTED_LANGUAGES[confirmedLang]}.`,
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to verify language switch OTP' });
  }
});

module.exports = router;
