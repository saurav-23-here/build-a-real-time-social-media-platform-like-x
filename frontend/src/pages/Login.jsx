import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, Info } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

export default function Login() {
  const { loginSuccess } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [otpStep, setOtpStep] = useState(false);
  const [pendingUserId, setPendingUserId] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpBanner, setOtpBanner] = useState(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', { identifier, password });

      if (data.requiresOtp) {
        setOtpStep(true);
        setPendingUserId(data.userId);
        setOtpBanner(data);
      } else {
        loginSuccess(data.token, data.user);
        navigate('/');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyChromeOtp = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login/verify-otp', {
        userId: pendingUserId,
        otp: otpCode,
      });
      loginSuccess(data.token, data.user);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'OTP verification failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-xdark border border-xborder rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="flex flex-col items-center text-center">
          <svg viewBox="0 0 24 24" className="w-10 h-10 fill-white mb-3">
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
          </svg>
          <h1 className="text-2xl font-extrabold">{t('signIn')}</h1>
          <p className="text-xs text-slate-400 mt-1">Build a Real-Time Social Media Platform Like X</p>
        </div>

        {/* Security Policy Notice (Task 3) */}
        <div className="p-3 rounded-2xl bg-sky-500/10 border border-sky-500/30 text-[11px] text-sky-200 space-y-1">
          <div className="flex items-center gap-1.5 font-bold text-sky-300">
            <Info className="w-3.5 h-3.5" />
            <span>Adaptive Login Security Active</span>
          </div>
          <p>• Google Chrome requires Email OTP verification.</p>
          <p>• Microsoft Edge / IE logs in immediately without extra OTP.</p>
          <p>• Mobile devices can log in between 10:00 AM – 1:00 PM IST.</p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/40 text-red-300 text-xs">
            {error}
          </div>
        )}

        {!otpStep ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Email or Username</label>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="you@example.com or username"
                className="w-full px-4 py-3 rounded-xl bg-black border border-xborder text-sm text-white focus:outline-none focus:border-xblue"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs text-slate-400">Password</label>
                <Link to="/forgot-password" className="text-xs text-xblue hover:underline font-medium">
                  {t('forgotPassword')}
                </Link>
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-3 rounded-xl bg-black border border-xborder text-sm text-white focus:outline-none focus:border-xblue"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-full bg-white text-black font-bold text-sm hover:bg-slate-200 transition disabled:opacity-50"
            >
              {loading ? 'Signing in...' : t('signIn')}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyChromeOtp} className="space-y-4">
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/40 text-xs text-amber-200 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-amber-300">
                <ShieldCheck className="w-4 h-4" />
                <span>{otpBanner?.message}</span>
              </div>
              {otpBanner?.demoOtp && (
                <div className="font-mono text-white pt-1">
                  Sandbox Chrome OTP: <strong>{otpBanner.demoOtp}</strong>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Enter 6-Digit Email OTP</label>
              <input
                type="text"
                maxLength={6}
                required
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                placeholder="123456"
                className="w-full px-4 py-3 rounded-xl bg-black border border-xborder text-center text-lg font-mono tracking-widest text-white focus:outline-none focus:border-xblue"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setOtpStep(false);
                  setOtpCode('');
                  setError('');
                }}
                className="flex-1 py-2.5 rounded-full border border-xborder text-sm font-semibold"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 py-2.5 rounded-full bg-xblue hover:bg-xbluehover text-white text-sm font-bold"
              >
                {loading ? 'Verifying...' : 'Verify OTP'}
              </button>
            </div>
          </form>
        )}

        <p className="text-center text-xs text-slate-400">
          Don't have an account?{' '}
          <Link to="/register" className="text-xblue font-bold hover:underline">
            {t('createAccount')}
          </Link>
        </p>
      </div>
    </div>
  );
}
