const nodemailer = require('nodemailer');

function getMailTransporter() {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS || process.env.SMTP_USER === 'your_email@gmail.com') {
    return null;
  }
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

async function sendSubscriptionInvoiceEmail({ user, subscription }) {
  const planTitle = subscription.plan.charAt(0).toUpperCase() + subscription.plan.slice(1);
  const quotaText = subscription.tweetLimit === -1 ? 'Unlimited Tweets' : `Up to ${subscription.tweetLimit} Tweets`;
  const dateIST = new Date(subscription.createdAt || Date.now()).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'full',
    timeStyle: 'short',
  });

  const html = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 560px; margin: 0 auto; background: #090d16; color: #f1f5f9; border: 1px solid #1e293b; border-radius: 14px; overflow: hidden;">
      <div style="background: linear-gradient(135deg, #0284c7, #1d4ed8); padding: 24px 28px;">
        <h1 style="margin: 0; font-size: 22px; color: #ffffff;">Subscription Invoice</h1>
        <p style="margin: 4px 0 0; color: #e0f2fe; font-size: 13px;">Build a Real-Time Social Media Platform Like X</p>
      </div>
      <div style="padding: 24px 28px;">
        <p style="margin-top: 0;">Hi <strong>${user.name}</strong> (@${user.username}),</p>
        <p style="color: #cbd5e1; font-size: 14px;">Thank you for subscribing! Your payment has been confirmed and your account benefits are active immediately.</p>
        
        <table style="width: 100%; border-collapse: collapse; margin: 20px 0; background: #111827; border-radius: 8px; overflow: hidden;">
          <tr>
            <td style="padding: 12px 16px; border-bottom: 1px solid #1f2937; color: #94a3b8; font-size: 13px;">Invoice Number</td>
            <td style="padding: 12px 16px; border-bottom: 1px solid #1f2937; font-weight: 600; text-align: right;">${subscription.invoiceNumber}</td>
          </tr>
          <tr>
            <td style="padding: 12px 16px; border-bottom: 1px solid #1f2937; color: #94a3b8; font-size: 13px;">Subscription Plan</td>
            <td style="padding: 12px 16px; border-bottom: 1px solid #1f2937; font-weight: 600; color: #38bdf8; text-align: right;">${planTitle} Plan</td>
          </tr>
          <tr>
            <td style="padding: 12px 16px; border-bottom: 1px solid #1f2937; color: #94a3b8; font-size: 13px;">Tweet Quota</td>
            <td style="padding: 12px 16px; border-bottom: 1px solid #1f2937; font-weight: 600; text-align: right;">${quotaText}</td>
          </tr>
          <tr>
            <td style="padding: 12px 16px; border-bottom: 1px solid #1f2937; color: #94a3b8; font-size: 13px;">Payment Gateway</td>
            <td style="padding: 12px 16px; border-bottom: 1px solid #1f2937; text-transform: uppercase; text-align: right;">${subscription.gateway}</td>
          </tr>
          <tr>
            <td style="padding: 12px 16px; border-bottom: 1px solid #1f2937; color: #94a3b8; font-size: 13px;">Transaction ID</td>
            <td style="padding: 12px 16px; border-bottom: 1px solid #1f2937; font-family: monospace; font-size: 12px; text-align: right;">${subscription.paymentId}</td>
          </tr>
          <tr>
            <td style="padding: 12px 16px; border-bottom: 1px solid #1f2937; color: #94a3b8; font-size: 13px;">Date (IST)</td>
            <td style="padding: 12px 16px; border-bottom: 1px solid #1f2937; font-size: 13px; text-align: right;">${dateIST}</td>
          </tr>
          <tr>
            <td style="padding: 14px 16px; font-weight: 700; font-size: 15px;">Total Paid</td>
            <td style="padding: 14px 16px; font-weight: 700; font-size: 18px; color: #4ade80; text-align: right;">₹${subscription.amountINR}.00 INR</td>
          </tr>
        </table>

        <p style="color: #64748b; font-size: 12px; margin-bottom: 0;">This is an automated billing receipt from X Platform.</p>
      </div>
    </div>
  `;

  const transporter = getMailTransporter();
  if (!transporter) {
    console.log(`[INVOICE EMAIL SANDBOX] Sent invoice ${subscription.invoiceNumber} for ${planTitle} Plan (₹${subscription.amountINR}) to ${user.email}`);
    return { sent: true, sandbox: true };
  }

  await transporter.sendMail({
    from: process.env.EMAIL_FROM || process.env.SMTP_USER,
    to: user.email,
    subject: `Invoice ${subscription.invoiceNumber} — ${planTitle} Plan Subscription Confirmed`,
    html,
  });

  return { sent: true, sandbox: false };
}

module.exports = { sendSubscriptionInvoiceEmail };
