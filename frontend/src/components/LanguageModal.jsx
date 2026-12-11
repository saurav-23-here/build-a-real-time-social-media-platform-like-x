import React, { useState } from 'react';
import { Globe, ShieldCheck, X, Mail, Smartphone } from 'lucide-react';
import { LANGUAGES } from '../i18n/translations';
import { useLanguage } from '../context/LanguageContext';
import api from '../services/api';

export default function LanguageModal() {
  const { language, isLanguageModalOpen, closeLanguageModal, applyVerifiedLanguage, t } = useLanguage();
  const [selectedLang, setSelectedLang] = useState(language);
  const [step, setStep] = useState('select'); // 'select' | 'verify'
  const [otp, setOtp] = useState('');
  const [otpMeta, setOtpMeta] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isLanguageModalOpen) return null;

  const handleRequestOtp = async (langCode) => {
    setSelectedLang(langCode);
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/users/language/request-otp', { targetLanguage: langCode });
      setOtpMeta(data);
      setStep('verify');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send verification OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/users/language/verify-otp', {
        otp,
        targetLanguage: selectedLang,
      });
      applyVerifiedLanguage(data.preferredLanguage);
      setStep('select');
      setOtp('');
      setOtpMeta(null);
      closeLanguageModal();
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid OTP code');
    } finally {
      setLoading(false);
    }
  };

  const resetAndClose = () => {
    setStep('select');
    setOtp('');
    setOtpMeta(null);
    setError('');
    closeLanguageModal();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-md bg-xdark border border-xborder rounded-2xl p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Globe className="w-5 h-5 text-xblue" />
            <h2 className="text-lg font-bold text-white">{t('switchLanguage')}</h2>
          </div>
          <button onClick={resetAndClose} className="p-1.5 rounded-full hover:bg-white/10 text-slate-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-slate-400 mb-4">
          Security Policy: Switching to <strong className="text-sky-400">French</strong> requires verification via your{' '}
          <strong>registered Email OTP</strong>. All other languages require verification via your{' '}
          <strong>registered Mobile SMS OTP</strong>.
        </p>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/40 text-red-300 text-xs">
            {error}
          </div>
        )}

        {step === 'select' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {LANGUAGES.map((lang) => {
              const isCurrent = language === lang.code;
              const isFrench = lang.code === 'fr';
              return (
                <button
                  key={lang.code}
                  disabled={loading}
                  onClick={() => handleRequestOtp(lang.code)}
                  className={`flex flex-col items-start p-3.5 rounded-xl border text-left transition ${
                    isCurrent
                      ? 'border-xblue bg-xblue/15 text-white'
                      : 'border-xborder bg-black/50 hover:border-slate-500 text-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="font-bold text-sm">{lang.native}</span>
                    {isCurrent && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-xblue text-white font-semibold">
                        Active
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-slate-400 mt-0.5">{lang.label}</span>
                  <span className="mt-2 inline-flex items-center gap-1 text-[11px] text-sky-400">
                    {isFrench ? <Mail className="w-3 h-3" /> : <Smartphone className="w-3 h-3" />}
                    {isFrench ? 'Email OTP' : 'Mobile OTP'}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div className="p-3.5 rounded-xl bg-sky-500/10 border border-sky-500/30 text-xs text-sky-200 space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-sky-300">
                <ShieldCheck className="w-4 h-4" />
                <span>{otpMeta?.message}</span>
              </div>
              {otpMeta?.demoOtp && (
                <div className="pt-1 font-mono text-amber-300">
                  Sandbox OTP: <strong>{otpMeta.demoOtp}</strong>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1.5">Enter 6-Digit Verification OTP</label>
              <input
                type="text"
                maxLength={6}
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="123456"
                className="w-full px-4 py-3 rounded-xl bg-black border border-xborder text-center text-lg font-mono tracking-widest text-white focus:outline-none focus:border-xblue"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setStep('select');
                  setOtp('');
                  setError('');
                }}
                className="flex-1 py-2.5 rounded-full border border-xborder text-sm font-semibold hover:bg-white/5"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={loading || otp.length < 4}
                className="flex-1 py-2.5 rounded-full bg-xblue hover:bg-xbluehover text-white text-sm font-bold disabled:opacity-50"
              >
                {loading ? 'Verifying...' : 'Verify & Apply'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
