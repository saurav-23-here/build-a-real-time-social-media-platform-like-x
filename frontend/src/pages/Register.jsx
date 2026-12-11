import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

export default function Register() {
  const { loginSuccess } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    username: '',
    email: '',
    phone: '',
    password: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/register', form);
      loginSuccess(data.token, data.user);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-xdark border border-xborder rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5">
        <div className="flex flex-col items-center text-center">
          <svg viewBox="0 0 24 24" className="w-9 h-9 fill-white mb-2">
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
          </svg>
          <h1 className="text-2xl font-extrabold">{t('createAccount')}</h1>
          <p className="text-xs text-slate-400 mt-1">Join the Real-Time Social Media Platform</p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/40 text-red-300 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs text-slate-400 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Aarav Sharma"
              className="w-full px-4 py-2.5 rounded-xl bg-black border border-xborder text-sm text-white focus:outline-none focus:border-xblue"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Username (@handle)</label>
            <input
              type="text"
              required
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              placeholder="aarav_dev"
              className="w-full px-4 py-2.5 rounded-xl bg-black border border-xborder text-sm text-white focus:outline-none focus:border-xblue"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Email Address (for OTPs & Invoices)</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="aarav@example.com"
              className="w-full px-4 py-2.5 rounded-xl bg-black border border-xborder text-sm text-white focus:outline-none focus:border-xblue"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Phone Number (for SMS OTP & Reset)</label>
            <input
              type="tel"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+919876543210"
              className="w-full px-4 py-2.5 rounded-xl bg-black border border-xborder text-sm text-white focus:outline-none focus:border-xblue"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Minimum 6 characters"
              className="w-full px-4 py-2.5 rounded-xl bg-black border border-xborder text-sm text-white focus:outline-none focus:border-xblue"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-full bg-xblue hover:bg-xbluehover text-white font-bold text-sm transition disabled:opacity-50"
          >
            {loading ? 'Creating account...' : t('createAccount')}
          </button>
        </form>

        <p className="text-center text-xs text-slate-400">
          Already have an account?{' '}
          <Link to="/login" className="text-xblue font-bold hover:underline">
            {t('signIn')}
          </Link>
        </p>
      </div>
    </div>
  );
}
