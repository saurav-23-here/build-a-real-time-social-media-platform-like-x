const express = require('express');
const crypto = require('crypto');
const Subscription = require('../models/Subscription');
const { protect } = require('../middleware/auth');
const { isWithinISTWindow } = require('../utils/timeWindow');
const { sendSubscriptionInvoiceEmail } = require('../utils/invoiceMailer');

const router = express.Router();

const PLANS = {
  free: { id: 'free', name: 'Free Plan', priceINR: 0, tweetLimit: 1 },
  bronze: { id: 'bronze', name: 'Bronze Plan', priceINR: 100, tweetLimit: 3 },
  silver: { id: 'silver', name: 'Silver Plan', priceINR: 300, tweetLimit: 5 },
  gold: { id: 'gold', name: 'Gold Plan', priceINR: 1000, tweetLimit: -1 },
};

// GET /api/subscriptions/plans
router.get('/plans', protect, async (req, res) => {
  const windowStatus = isWithinISTWindow(10, 0, 11, 0);
  const invoices = await Subscription.find({ user: req.user._id }).sort({ createdAt: -1 });

  res.json({
    plans: Object.values(PLANS),
    currentPlan: req.user.subscriptionPlan,
    tweetsPostedCount: req.user.tweetsPostedCount,
    paymentWindow: {
      allowed: windowStatus.allowed,
      currentIST: windowStatus.currentIST,
      windowLabel: '10:00 AM – 11:00 AM IST',
    },
    invoices,
  });
});

/**
 * POST /api/subscriptions/create-order
 * Task 1: Payments allowed ONLY between 10:00 AM and 11:00 AM IST.
 */
router.post('/create-order', protect, async (req, res) => {
  try {
    const windowCheck = isWithinISTWindow(10, 0, 11, 0);
    if (!windowCheck.allowed) {
      return res.status(403).json({
        message: `Payments are strictly allowed only between 10:00 AM and 11:00 AM IST. Current IST time: ${windowCheck.currentIST}.`,
        paymentBlocked: true,
      });
    }

    const { planId, gateway = 'razorpay' } = req.body;
    const plan = PLANS[planId];
    if (!plan || plan.id === 'free') {
      return res.status(400).json({ message: 'Please select a valid paid plan (Bronze, Silver, or Gold).' });
    }

    if (gateway === 'razorpay') {
      const keyId = process.env.RAZORPAY_KEY_ID;
      const keySecret = process.env.RAZORPAY_KEY_SECRET;

      if (keyId && keySecret && !keyId.includes('xxxxx')) {
        const Razorpay = require('razorpay');
        const instance = new Razorpay({ key_id: keyId, key_secret: keySecret });
        const order = await instance.orders.create({
          amount: plan.priceINR * 100,
          currency: 'INR',
          receipt: `rcpt_${Date.now()}`,
        });
        return res.json({
          gateway: 'razorpay',
          orderId: order.id,
          amount: order.amount,
          currency: 'INR',
          keyId,
          plan,
        });
      }

      // Sandbox fallback if Razorpay test keys are not set yet
      return res.json({
        gateway: 'razorpay',
        sandbox: true,
        orderId: `order_rzp_test_${crypto.randomBytes(6).toString('hex')}`,
        amount: plan.priceINR * 100,
        currency: 'INR',
        plan,
      });
    }

    if (gateway === 'stripe') {
      const stripeSecret = process.env.STRIPE_SECRET_KEY;
      if (stripeSecret && !stripeSecret.includes('xxxx')) {
        const stripe = require('stripe')(stripeSecret);
        const paymentIntent = await stripe.paymentIntents.create({
          amount: plan.priceINR * 100,
          currency: 'inr',
          metadata: { userId: String(req.user._id), planId: plan.id },
        });
        return res.json({
          gateway: 'stripe',
          orderId: paymentIntent.id,
          clientSecret: paymentIntent.client_secret,
          amount: plan.priceINR * 100,
          currency: 'INR',
          plan,
        });
      }

      return res.json({
        gateway: 'stripe',
        sandbox: true,
        orderId: `pi_stripe_test_${crypto.randomBytes(6).toString('hex')}`,
        amount: plan.priceINR * 100,
        currency: 'INR',
        plan,
      });
    }

    res.status(400).json({ message: 'Unsupported payment gateway. Choose razorpay or stripe.' });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to create payment order' });
  }
});

/**
 * POST /api/subscriptions/verify-payment
 * Verifies payment (also guarded by 10:00 AM - 11:00 AM IST window),
 * upgrades user's plan, creates invoice, and emails invoice + plan details.
 */
router.post('/verify-payment', protect, async (req, res) => {
  try {
    const windowCheck = isWithinISTWindow(10, 0, 11, 0);
    if (!windowCheck.allowed) {
      return res.status(403).json({
        message: `Payment verification is only allowed between 10:00 AM and 11:00 AM IST. Current IST time: ${windowCheck.currentIST}.`,
      });
    }

    const { planId, gateway = 'razorpay', orderId, paymentId, signature, sandbox } = req.body;
    const plan = PLANS[planId];
    if (!plan || plan.id === 'free') {
      return res.status(400).json({ message: 'Invalid subscription plan.' });
    }

    // Verify Razorpay signature when live/test keys are configured and not in sandbox simulation
    if (gateway === 'razorpay' && !sandbox && process.env.RAZORPAY_KEY_SECRET && !process.env.RAZORPAY_KEY_SECRET.includes('xxxx')) {
      const expectedSignature = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(`${orderId}|${paymentId}`)
        .digest('hex');

      if (expectedSignature !== signature) {
        return res.status(400).json({ message: 'Payment signature verification failed.' });
      }
    }

    const invoiceNumber = `INV-${new Date().getFullYear()}-${crypto.randomInt(100000, 999999)}`;
    const finalPaymentId = paymentId || `pay_${crypto.randomBytes(6).toString('hex')}`;

    const subscription = await Subscription.create({
      user: req.user._id,
      plan: plan.id,
      amountINR: plan.priceINR,
      tweetLimit: plan.tweetLimit,
      gateway,
      orderId: orderId || `ord_${Date.now()}`,
      paymentId: finalPaymentId,
      invoiceNumber,
      status: 'paid',
    });

    req.user.subscriptionPlan = plan.id;
    req.user.subscriptionExpiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    await req.user.save();

    // Send invoice & subscription details email
    await sendSubscriptionInvoiceEmail({ user: req.user, subscription });

    res.json({
      message: `Upgraded to ${plan.name}! Invoice (${invoiceNumber}) has been emailed to ${req.user.email}.`,
      subscription,
      user: {
        subscriptionPlan: req.user.subscriptionPlan,
        tweetLimit: plan.tweetLimit,
        tweetsPostedCount: req.user.tweetsPostedCount,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Payment verification failed' });
  }
});

module.exports = router;
