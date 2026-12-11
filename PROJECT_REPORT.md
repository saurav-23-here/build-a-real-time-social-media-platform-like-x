# Internship Project Report
## Project Title: Build a Real-Time Social Media Platform Like X
**Domain:** Full Stack Web Development (MERN Stack)  
**Tech Stack:** MongoDB, Express.js, React.js, Node.js, Socket.IO, Tailwind CSS  

---

### 1. Executive Summary
This project extends the training-phase MERN social media platform inspired by **X** into a production-ready, responsive web application incorporating six real-world security, monetization, multimedia, real-time notification, and localization features.

### 2. Architecture Overview
- **Frontend:** Single Page Application built with React 18, React Router v6, Tailwind CSS, Axios, and Socket.IO Client. Fully responsive across mobile, tablet, and desktop viewports.
- **Backend:** RESTful API and WebSocket server built with Node.js, Express.js, and Socket.IO, backed by MongoDB Atlas via Mongoose ODM.
- **Timezone Precision:** All IST time-gated business rules (`10:00–11:00 AM IST` payments, `10:00 AM–1:00 PM IST` mobile login, `2:00–7:00 PM IST` audio uploads) are evaluated server-side in `Asia/Kolkata` (`UTC+5:30`) using `Intl.DateTimeFormat`.

### 3. Feature Implementation Summary
1. **Subscription Tiers & Payment Gateways:** Implemented Free (1 tweet), Bronze (₹100/mo, 3 tweets), Silver (₹300/mo, 5 tweets), and Gold (₹1000/mo, unlimited tweets) with Razorpay & Stripe integration, `10:00–11:00 AM IST` enforcement, and automated email invoicing.
2. **Forgot Password & Letters-Only Password Generator:** Built `/forgot-password` supporting email or phone recovery, strict 1-request-per-day enforcement (`"You can use this option only one time per day."`), and a cryptographic letters-only (`A–Z`, `a–z`) password generator.
3. **Login Security & Device History:** Captures Browser, OS, Device Category (`desktop`, `laptop`, `mobile`), and IP address into `LoginHistory`. Enforces Email OTP for Google Chrome, password-only instant access for Microsoft browsers, and `10:00 AM–1:00 PM IST` access control for mobile devices.
4. **Audio Tweets:** Supports browser voice recording (`MediaRecorder`) and audio uploads with Email OTP verification, `<= 5 minutes` duration and `<= 100 MB` file size validation, and `2:00–7:00 PM IST` upload gating.
5. **Keyword Browser Notifications:** Uses Socket.IO + browser `Notification` API to display full tweet popups for tweets containing `"cricket"` or `"science"`, controlled via a user profile toggle.
6. **Multi-Language Localization with OTP Verification:** Supports English, Spanish, Hindi, Portuguese, Chinese, and French across all screens, requiring Email OTP for French and Mobile SMS OTP for all other languages.
