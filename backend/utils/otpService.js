const crypto = require('crypto');
const nodemailer = require('nodemailer');
const Otp = require('../models/Otp');

function generate6DigitOtp() {
  return String(crypto.randomInt(100000, 999999));
}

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

async function sendEmailOtp({ email, code, purposeLabel }) {
  const transporter = getMailTransporter();
  if (!transporter) {
    console.log(`[EMAIL OTP SANDBOX] To: ${email} | Purpose: ${purposeLabel} | OTP: ${code}`);
    return { delivered: false, sandbox: true };
  }

  await transporter.sendMail({
    from: process.env.EMAIL_FROM || process.env.SMTP_USER,
    to: email,
    subject: `Your X Platform Verification Code: ${code}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; background: #0f172a; color: #f8fafc; border-radius: 12px;">
        <h2 style="margin: 0 0 12px; color: #38bdf8;">X Platform Security Verification</h2>
        <p style="color: #cbd5e1; font-size: 14px;">Use the verification code below to complete your <strong>${purposeLabel}</strong>:</p>
        <div style="margin: 20px 0; padding: 16px; background: #1e293b; border-radius: 8px; text-align: center; font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #ffffff;">
          ${code}
        </div>
        <p style="color: #94a3b8; font-size: 12px;">This code expires in 10 minutes. If you did not request this, please ignore this email.</p>
      </div>
    `,
  });

  return { delivered: true, sandbox: false };
}

async function sendSmsOtp({ phone, code, purposeLabel }) {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const fromPhone = process.env.TWILIO_PHONE_NUMBER;

  if (!sid || !token || !fromPhone) {
    console.log(`[SMS OTP SANDBOX] To: ${phone} | Purpose: ${purposeLabel} | OTP: ${code}`);
    return { delivered: false, sandbox: true };
  }

  const twilio = require('twilio')(sid, token);
  await twilio.messages.create({
    body: `X Platform OTP for ${purposeLabel}: ${code}. Valid for 10 minutes.`,
    from: fromPhone,
    to: phone.startsWith('+') ? phone : `+91${phone}`,
  });

  return { delivered: true, sandbox: false };
}

async function createAndDispatchOtp({ identifier, targetContact, channel, purpose, purposeLabel, meta = {} }) {
  await Otp.deleteMany({ identifier, purpose });
  const code = generate6DigitOtp();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 mins

  await Otp.create({
    identifier,
    code,
    channel,
    purpose,
    meta,
    expiresAt,
  });

  let dispatchResult;
  if (channel === 'email') {
    dispatchResult = await sendEmailOtp({ email: targetContact, code, purposeLabel });
  } else {
    dispatchResult = await sendSmsOtp({ phone: targetContact, code, purposeLabel });
  }

  const isDemoMode = process.env.DEMO_OTP_MODE !== 'false' || dispatchResult.sandbox;

  return {
    channel,
    maskedTarget: maskContact(targetContact, channel),
    demoOtp: isDemoMode ? code : undefined,
  };
}

async function verifyOtpCode({ identifier, purpose, code }) {
  const record = await Otp.findOne({ identifier, purpose }).sort({ createdAt: -1 });
  if (!record) {
    return { valid: false, message: 'OTP expired or not found. Please request a new code.' };
  }
  if (record.expiresAt < new Date()) {
    await Otp.deleteOne({ _id: record._id });
    return { valid: false, message: 'OTP has expired. Please request a new code.' };
  }
  if (record.code !== String(code).trim()) {
    return { valid: false, message: 'Invalid OTP code. Please try again.' };
  }

  const meta = record.meta;
  await Otp.deleteOne({ _id: record._id });
  return { valid: true, meta };
}

function maskContact(contact, channel) {
  if (!contact) return '';
  if (channel === 'email') {
    const [user, domain] = contact.split('@');
    if (!domain) return contact;
    return `${user.slice(0, 2)}***@${domain}`;
  }
  const digits = contact.replace(/\D/g, '');
  return `******${digits.slice(-4)}`;
}

module.exports = {
  createAndDispatchOtp,
  verifyOtpCode,
};
