const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const LoginHistory = require('../models/LoginHistory');
const { parseDeviceInfo } = require('../utils/deviceParser');
const { isWithinISTWindow, getISTComponents } = require('../utils/timeWindow');
const { createAndDispatchOtp, verifyOtpCode } = require('../utils/otpService');
const { generateLettersOnlyPassword } = require('../utils/passwordGen');
const { protect } = require('../middleware/auth');

const router = express.Router();

function generateToken(userId) {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET || 'dev_jwt_secret_x_platform', {
    expiresIn: '7d',
  });
}

function sanitizeUser(user) {
  return {
    _id: user._id,
    name: user.name,
    username: user.username,
    email: user.email,
    phone: user.phone,
    bio: user.bio,
    avatar: user.avatar,
    followers: user.followers,
    following: user.following,
    subscriptionPlan: user.subscriptionPlan,
    subscriptionExpiresAt: user.subscriptionExpiresAt,
    tweetsPostedCount: user.tweetsPostedCount,
    tweetLimit: user.getTweetLimit() === Infinity ? -1 : user.getTweetLimit(),
    keywordNotificationsEnabled: user.keywordNotificationsEnabled,
    preferredLanguage: user.preferredLanguage,
    createdAt: user.createdAt,
  };
}

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, username, email, phone, password } = req.body;
    if (!name || !username || !email || !phone || !password) {
      return res.status(400).json({ message: 'All fields (name, username, email, phone, password) are required.' });
    }

    const cleanUsername = username.replace(/^@/, '').toLowerCase().trim();
    const existing = await User.findOne({
      $or: [{ email: email.toLowerCase() }, { username: cleanUsername }, { phone: phone.trim() }],
    });

    if (existing) {
      return res.status(400).json({ message: 'User with this email, username, or phone already exists.' });
    }

    const user = await User.create({
      name: name.trim(),
      username: cleanUsername,
      email: email.toLowerCase().trim(),
      phone: phone.trim(),
      password,
    });

    const device = parseDeviceInfo(req);
    await LoginHistory.create({
      user: user._id,
      browser: device.browser,
      os: device.os,
      deviceCategory: device.deviceCategory,
      ipAddress: device.ipAddress,
      status: 'success',
      authMethod: 'registration',
    });

    res.status(201).json({
      token: generateToken(user._id),
      user: sanitizeUser(user),
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Registration failed' });
  }
});

/**
 * POST /api/auth/login
 * Task 3 Rules:
 * 1. Capture Browser, OS, Device Category (desktop/laptop/mobile), IP Address in LoginHistory.
 * 2. If Mobile device => block outside 10:00 AM - 1:00 PM IST.
 * 3. If Microsoft Browser (Edge / IE) => allow immediate login without extra OTP.
 * 4. If Google Chrome => require OTP sent to registered email.
 */
router.post('/login', async (req, res) => {
  try {
    const { identifier, password } = req.body;
    if (!identifier || !password) {
      return res.status(400).json({ message: 'Email/Username and password are required.' });
    }

    const query = identifier.includes('@')
      ? { email: identifier.toLowerCase().trim() }
      : { username: identifier.replace(/^@/, '').toLowerCase().trim() };

    const user = await User.findOne(query);
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: 'Invalid credentials.' });
    }

    const device = parseDeviceInfo(req);

    // Rule A: Mobile devices restricted to 10:00 AM - 1:00 PM IST
    if (device.deviceCategory === 'mobile') {
      const mobileWindow = isWithinISTWindow(10, 0, 13, 0);
      if (!mobileWindow.allowed) {
        await LoginHistory.create({
          user: user._id,
          browser: device.browser,
          os: device.os,
          deviceCategory: device.deviceCategory,
          ipAddress: device.ipAddress,
          status: 'blocked',
          authMethod: 'blocked-mobile-hours',
          reason: `Mobile login attempted outside 10:00 AM - 1:00 PM IST (${mobileWindow.currentIST})`,
        });

        return res.status(403).json({
          message: `Mobile device logins are only permitted between 10:00 AM and 1:00 PM IST. Current time: ${mobileWindow.currentIST}.`,
          device,
        });
      }
    }

    // Rule B: Microsoft Browser (Edge / IE) -> instant login without extra OTP
    if (device.isMicrosoftBrowser) {
      await LoginHistory.create({
        user: user._id,
        browser: device.browser,
        os: device.os,
        deviceCategory: device.deviceCategory,
        ipAddress: device.ipAddress,
        status: 'success',
        authMethod: 'microsoft-browser-direct',
      });

      return res.json({
        requiresOtp: false,
        token: generateToken(user._id),
        user: sanitizeUser(user),
        device,
        message: `Logged in directly via ${device.browser} without additional OTP.`,
      });
    }

    // Rule C: Google Chrome -> require OTP sent to registered email
    if (device.isGoogleChrome) {
      const otpDispatch = await createAndDispatchOtp({
        identifier: String(user._id),
        targetContact: user.email,
        channel: 'email',
        purpose: 'login-chrome',
        purposeLabel: 'Google Chrome Login Verification',
        meta: {
          browser: device.browser,
          os: device.os,
          deviceCategory: device.deviceCategory,
          ipAddress: device.ipAddress,
        },
      });

      return res.json({
        requiresOtp: true,
        userId: user._id,
        maskedEmail: otpDispatch.maskedTarget,
        demoOtp: otpDispatch.demoOtp,
        device,
        message: `Google Chrome detected. Please verify the OTP sent to ${otpDispatch.maskedTarget}.`,
      });
    }

    // Other browsers (Firefox, Safari, etc.) -> standard login + history record
    await LoginHistory.create({
      user: user._id,
      browser: device.browser,
      os: device.os,
      deviceCategory: device.deviceCategory,
      ipAddress: device.ipAddress,
      status: 'success',
      authMethod: 'standard-password',
    });

    return res.json({
      requiresOtp: false,
      token: generateToken(user._id),
      user: sanitizeUser(user),
      device,
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Login failed' });
  }
});

// POST /api/auth/login/verify-otp (Completes Google Chrome login)
router.post('/login/verify-otp', async (req, res) => {
  try {
    const { userId, otp } = req.body;
    if (!userId || !otp) {
      return res.status(400).json({ message: 'User ID and OTP are required.' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const check = await verifyOtpCode({
      identifier: String(user._id),
      purpose: 'login-chrome',
      code: otp,
    });

    if (!check.valid) {
      return res.status(400).json({ message: check.message });
    }

    const device = parseDeviceInfo(req);
    await LoginHistory.create({
      user: user._id,
      browser: check.meta?.browser || device.browser,
      os: check.meta?.os || device.os,
      deviceCategory: check.meta?.deviceCategory || device.deviceCategory,
      ipAddress: check.meta?.ipAddress || device.ipAddress,
      status: 'success',
      authMethod: 'chrome-email-otp',
    });

    res.json({
      token: generateToken(user._id),
      user: sanitizeUser(user),
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'OTP verification failed' });
  }
});

// GET /api/auth/me
router.get('/me', protect, async (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
});

// GET /api/auth/login-history (Task 3: Display login history on user profile)
router.get('/login-history', protect, async (req, res) => {
  try {
    const history = await LoginHistory.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(30);
    res.json({ history });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load login history' });
  }
});

/**
 * Task 2: Forgot Password
 * - Reset via registered email OR phone number
 * - Allowed ONLY ONE TIME PER DAY ("You can use this option only one time per day.")
 * - Letters-only password generator (A-Z, a-z only; no digits/special chars)
 */
router.get('/generate-password', (req, res) => {
  const length = Number(req.query.length) || 12;
  const generatedPassword = generateLettersOnlyPassword(length);
  res.json({ password: generatedPassword });
});

router.post('/forgot-password/request', async (req, res) => {
  try {
    const { contact } = req.body; // email or phone
    if (!contact || !contact.trim()) {
      return res.status(400).json({ message: 'Please enter your registered email address or phone number.' });
    }

    const cleanContact = contact.trim();
    const isEmail = cleanContact.includes('@');
    const user = isEmail
      ? await User.findOne({ email: cleanContact.toLowerCase() })
      : await User.findOne({ phone: cleanContact });

    if (!user) {
      return res.status(404).json({ message: 'No account found with that email address or phone number.' });
    }

    const todayIST = getISTComponents().dateString;
    if (user.lastPasswordResetDate === todayIST) {
      return res.status(429).json({
        message: 'You can use this option only one time per day.',
        limitReached: true,
      });
    }

    // Record daily usage immediately on request so users cannot request multiple resets per day
    user.lastPasswordResetDate = todayIST;
    await user.save();

    const channel = isEmail ? 'email' : 'sms';
    const targetContact = isEmail ? user.email : user.phone;

    const otpDispatch = await createAndDispatchOtp({
      identifier: String(user._id),
      targetContact,
      channel,
      purpose: 'forgot-password',
      purposeLabel: 'Password Reset',
    });

    res.json({
      userId: user._id,
      channel,
      maskedTarget: otpDispatch.maskedTarget,
      demoOtp: otpDispatch.demoOtp,
      message: `Password reset OTP sent to your registered ${channel === 'email' ? 'email' : 'phone number'} (${otpDispatch.maskedTarget}).`,
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to initiate password reset' });
  }
});

router.post('/forgot-password/reset', async (req, res) => {
  try {
    const { userId, otp, newPassword } = req.body;
    if (!userId || !otp || !newPassword) {
      return res.status(400).json({ message: 'User ID, OTP, and new password are required.' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long.' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const check = await verifyOtpCode({
      identifier: String(user._id),
      purpose: 'forgot-password',
      code: otp,
    });

    if (!check.valid) {
      return res.status(400).json({ message: check.message });
    }

    user.password = newPassword;
    await user.save();

    res.json({
      message: 'Password reset successful! You can now log in with your new password.',
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Password reset failed' });
  }
});

module.exports = router;
