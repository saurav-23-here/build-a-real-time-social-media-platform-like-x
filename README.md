# Build a Real-Time Social Media Platform Like X

A full-stack MERN (MongoDB, Express.js, React.js, Node.js + Socket.IO) real-time social media web application inspired by **X**, built for the **Full Stack Web Development Internship** at **Elevance Skills**.

---

## Implemented Internship Features

1. **Subscription Plans & Payment Gateway (`Razorpay` & `Stripe`)**
   - **Free Plan (₹0/month):** Up to **1 tweet**
   - **Bronze Plan (₹100/month):** Up to **3 tweets**
   - **Silver Plan (₹300/month):** Up to **5 tweets**
   - **Gold Plan (₹1000/month):** **Unlimited tweets**
   - **IST Payment Window Restriction:** Payments are strictly permitted only between **10:00 AM and 11:00 AM IST** (`Asia/Kolkata`); attempts outside this window are blocked.
   - **Automated Email Invoice:** Sends a formatted billing invoice & plan confirmation email immediately after payment verification.

2. **Account Recovery (`/forgot-password`)**
   - Dedicated route and page supporting password reset via **registered email address** or **phone number**.
   - **Daily Rate Limit:** Strictly limited to **1 request per day**; repeat requests on the same day return: `"You can use this option only one time per day."`
   - **Letters-Only Password Generator:** Generates cryptographically random passwords using **only uppercase (`A–Z`) and lowercase (`a–z`) letters**, explicitly excluding numbers and special characters.

3. **Adaptive Login Security, Device Tracking & Login History**
   - Captures and stores **Browser Type**, **Operating System**, **Device Category** (`desktop`, `laptop`, or `mobile`), and **IP Address** on every login attempt in MongoDB and displays them in the user's **Profile → Login History** tab.
   - **Google Chrome:** Requires **Email OTP** verification before granting session access.
   - **Microsoft Browsers (Edge / IE):** Allowed immediate login without extra OTP verification.
   - **Mobile Device Time Window:** Mobile logins are restricted to **10:00 AM – 1:00 PM IST** and blocked outside this window.

4. **Voice & Audio Tweets**
   - Record live voice directly in the browser (`MediaRecorder` API) or upload audio files.
   - **Mandatory Email OTP Verification:** Users must verify an OTP sent to their registered email before publishing an audio tweet.
   - **Strict Upload Limits:** Enforces **max 5 minutes (300 seconds)** duration and **max 100 MB** file size.
   - **IST Time Restriction:** Audio tweet uploads are permitted only between **2:00 PM and 7:00 PM IST**.

5. **Real-Time Keyword Browser Notifications (`Notification` API)**
   - Listens to live Socket.IO tweet events and triggers browser popup notifications displaying the **full tweet content** whenever a tweet contains **`cricket`** or **`science`**.
   - Includes a persistent enable/disable toggle on the user's **Profile** page.

6. **Multi-Language Support with OTP Verification**
   - Full UI translation across **6 languages**: **English (`en`), Spanish (`es`), Hindi (`hi`), Portuguese (`pt`), Chinese (`zh`), and French (`fr`)**.
   - Selecting **French** sends an OTP to the user's **registered email address**; selecting any of the other 5 languages sends an OTP to the user's **registered mobile number** before applying the language switch.

---

## Project Structure

```text
build-a-real-time-social-media-platform-like-x/
├── backend/
│   ├── config/db.js
│   ├── middleware/
│   │   ├── auth.js
│   │   └── upload.js
│   ├── models/
│   │   ├── LoginHistory.js
│   │   ├── Otp.js
│   │   ├── Subscription.js
│   │   ├── Tweet.js
│   │   └── User.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── subscriptions.js
│   │   ├── tweets.js
│   │   └── users.js
│   ├── utils/
│   │   ├── deviceParser.js
│   │   ├── invoiceMailer.js
│   │   ├── otpService.js
│   │   ├── passwordGen.js
│   │   └── timeWindow.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── i18n/translations.js
│   │   ├── pages/
│   │   └── services/api.js
│   ├── .env.example
│   ├── netlify.toml
│   ├── vercel.json
│   └── package.json
├── PROJECT_REPORT.md
└── README.md
```

---

## Local Setup & Running

### 1. Backend Setup
```bash
cd backend
cp .env.example .env
# Update MONGO_URI and JWT_SECRET in backend/.env
npm install
npm run dev
```

### 2. Frontend Setup
```bash
cd frontend
cp .env.example .env
# Ensure VITE_API_URL=http://localhost:5000
npm install
npm run dev
```

---

## Push to GitHub & Deploy Live

### Step 1: Push to GitHub
```bash
git init
git add .
git commit -m "Complete Real-Time Social Media Platform Like X with all internship features"
git branch -M main
git remote add origin https://github.com/<your-username>/build-a-real-time-social-media-platform-like-x.git
git push -u origin main
```

### Step 2: Deploy Backend (Render / Railway)
1. Create a new **Web Service** connected to your GitHub repository.
2. Set **Root Directory** to `backend`.
3. Set **Build Command** to `npm install` and **Start Command** to `npm start`.
4. Add environment variables from `backend/.env.example` (`MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`, `DEMO_OTP_MODE=true`, plus optional SMTP/Twilio/Razorpay/Stripe keys).

### Step 3: Deploy Frontend (Vercel or Netlify)
1. Import your GitHub repository into **Vercel** or **Netlify**.
2. Set **Root Directory** to `frontend`.
3. Set **Build Command** to `npm run build` and **Output Directory** to `dist`.
4. Add environment variable `VITE_API_URL=https://<your-deployed-backend-url>`.
5. Deploy and verify the public live URL!
