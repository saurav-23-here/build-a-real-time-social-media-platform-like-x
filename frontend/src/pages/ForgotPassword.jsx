import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound, RefreshCw, Check, Copy, AlertTriangle, ArrowLeft } from 'lucide-react';
import api from '../services/api';

/**
 * Task 2: Dedicated Forgot Password Page & Route (/forgot-password)
 * - Reset via registered email OR phone number
 * - Daily rate limit: max 1 reset per day ("You can use this option only one time per day.")
 * - Letters-only password generator (ONLY A-Z and a-z, NO numbers or special characters)
 */
function generateClientLettersOnlyPassword(length = 12) {
  const upper = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const lower = 'abcdefghijklmnopqrstuvwxyz';
  const allLetters = upper + lower;
  const array = new Uint32Array(length);
  window.crypto.getRandomValues(array);

  const chars = [
    upper[array[0] % upper.length],
    lower[array[1] % lower.length],
  ];
  for (let i = 2; i < length; i++) {
    chars.push(allLetters[array[i] % allLetters.length]);
  }
  return chars.sort(() => Math.random() - 0.5).join('');
}

export default function ForgotPassword() {
  const [contact, setContact] = useState('');
  const [step, setStep] = useState('request'); // 'request' | 'reset' | 'done'
  const [userId, setUserId] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [generatedPass, setGeneratedPass] = useState('');
  const [copied, setCopied] = useState(false);

  const [dispatchInfo, setDispatchInfo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGeneratePassword = async () => {
    try {
      const { data } = await api.get('/auth/generate-password?length=12');
      setGeneratedPass(data.password);
      setNewPassword(data.password);
    } catch (_err) {
      const localPass = generateClientLettersOnlyPassword(12);
      setGeneratedPass(localPass);
      setNewPassword(localPass);
    }
    setCopied(false);
  };

  const handleCopyGenerated = () => {
    if (!generatedPass) return;
    navigator.clipboard.writeText(generatedPass);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRequestReset = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/forgot-password/request', { contact });
      setUserId(data.userId);
      setDispatchInfo(data);
      setStep('reset');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to process password reset request.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.post('/auth/forgot-password/reset', {
        userId,
        otp,
        newPassword,
      });
      setStep('done');
    } catch (err) {
      setError(err.response?.data?.message || 'Password reset failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-xdark border border-xborder rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5">
        <div className="flex items-center justify-between">
          <Link to="/login" className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white">
            <ArrowLeft className="w-4 h-4" />
            Back to Login
          </Link>
          <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 font-semibold">
            Limit: 1 Reset / Day
          </span>
        </div>

        <div className="flex flex-col items-center text-center">
          <div className="w-12 h-12 rounded-2xl bg-xblue/20 flex items-center justify-center text-xblue mb-3">
            <KeyRound className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-extrabold">Account Password Recovery</h1>
          <p className="text-xs text-slate-400 mt-1">
            Reset using your registered email address or phone number
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-500/15 border border-red-500/50 text-red-200 text-xs flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span className="font-medium">{error}</span>
          </div>
        )}

        {/* Letters-Only Password Generator Card (Always accessible on Forgot Password page) */}
        <div className="p-4 rounded-2xl bg-black/70 border border-xborder space-y-2.5">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-white">Letters-Only Password Generator</div>
              <div className="text-[11px] text-slate-400">
                Uses only A–Z &amp; a–z (no numbers or special characters)
              </div>
            </div>
            <button
              type="button"
              onClick={handleGeneratePassword}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-xblue hover:bg-xbluehover text-white text-xs font-bold"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Generate
            </button>
          </div>

          {generatedPass && (
            <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-xdark border border-sky-500/40">
              <code className="font-mono text-sm text-sky-300 tracking-wider">{generatedPass}</code>
              <button
                type="button"
                onClick={handleCopyGenerated}
                className="inline-flex items-center gap-1 text-xs text-slate-300 hover:text-white"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          )}
        </div>

        {step === 'request' && (
          <form onSubmit={handleRequestReset} className="space-y-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">
                Registered Email Address or Phone Number
              </label>
              <input
                type="text"
                required
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="you@example.com or +919876543210"
                className="w-full px-4 py-3 rounded-xl bg-black border border-xborder text-sm text-white focus:outline-none focus:border-xblue"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-full bg-white text-black font-bold text-sm hover:bg-slate-200 transition disabled:opacity-50"
            >
              {loading ? 'Sending Verification OTP...' : 'Send Reset OTP'}
            </button>
          </form>
        )}

        {step === 'reset' && (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/30 text-xs text-sky-200 space-y-1">
              <div>{dispatchInfo?.message}</div>
              {dispatchInfo?.demoOtp && (
                <div className="font-mono text-amber-300">
                  Sandbox Reset OTP: <strong>{dispatchInfo.demoOtp}</strong>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Verification OTP</label>
              <input
                type="text"
                maxLength={6}
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="Enter 6-digit OTP"
                className="w-full px-4 py-2.5 rounded-xl bg-black border border-xborder text-center font-mono tracking-widest text-white focus:outline-none focus:border-xblue"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">New Password (or click Generate above)</label>
              <input
                type="text"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter or generate password"
                className="w-full px-4 py-2.5 rounded-xl bg-black border border-xborder text-sm text-white focus:outline-none focus:border-xblue"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-full bg-xblue hover:bg-xbluehover text-white font-bold text-sm"
            >
              {loading ? 'Updating Password...' : 'Confirm New Password'}
            </button>
          </form>
        )}

        {step === 'done' && (
          <div className="text-center space-y-4 py-2">
            <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-sm font-medium">
              Your password has been updated successfully!
            </div>
            <Link
              to="/login"
              className="inline-block w-full py-3 rounded-full bg-white text-black font-bold text-sm hover:bg-slate-200"
            >
              Proceed to Login
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
