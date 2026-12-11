const mongoose = require('mongoose');

const subscriptionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    plan: {
      type: String,
      enum: ['bronze', 'silver', 'gold'],
      required: true,
    },
    amountINR: {
      type: Number,
      required: true,
    },
    tweetLimit: {
      type: Number, // 3, 5, or -1 for unlimited
      required: true,
    },
    gateway: {
      type: String,
      enum: ['razorpay', 'stripe'],
      required: true,
    },
    orderId: {
      type: String,
      required: true,
    },
    paymentId: {
      type: String,
      required: true,
    },
    invoiceNumber: {
      type: String,
      required: true,
      unique: true,
    },
    status: {
      type: String,
      enum: ['paid', 'failed'],
      default: 'paid',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Subscription', subscriptionSchema);
