import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Bell, Globe, Monitor, Laptop, Smartphone, Shield, Calendar, Sparkles } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { LANGUAGES } from '../i18n/translations';
import TweetCard from '../components/TweetCard';
import { triggerKeywordBrowserNotification } from '../context/SocketContext';

export default function Profile() {
  const { username } = useParams();
  const { user, updateUser } = useAuth();
  const { t, language, openLanguageModal } = useLanguage();

  const [profile, setProfile] = useState(null);
  const [tweets, setTweets] = useState([]);
  const [loginHistory, setLoginHistory] = useState([]);
  const [activeTab, setActiveTab] = useState('posts'); // 'posts' | 'login-history' | 'settings'
  const [loading, setLoading] = useState(true);

  const isOwnProfile = user?.username === username;

  const loadProfile = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/users/${username}`);
      setProfile(data.profile);
      setTweets(data.tweets || []);

      if (user?.username === username) {
        const histRes = await api.get('/auth/login-history');
        setLoginHistory(histRes.data.history || []);
      }
    } catch (_err) {
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, [username]);

  const handleFollowToggle = async () => {
    if (!profile) return;
    try {
      await api.post(`/users/${profile._id}/follow`);
      loadProfile();
    } catch (_err) {}
  };

  // Task 5: Toggle Keyword Browser Notifications on Profile Page
  const handleToggleNotifications = async () => {
    try {
      const nextState = !user?.keywordNotificationsEnabled;
      if (nextState && 'Notification' in window && Notification.permission !== 'granted') {
        await Notification.requestPermission();
      }
      const { data } = await api.patch('/users/notifications/toggle', { enabled: nextState });
      updateUser({ keywordNotificationsEnabled: data.keywordNotificationsEnabled });
    } catch (_err) {}
  };

  const handleTestNotificationPopup = () => {
    triggerKeywordBrowserNotification(
      {
        _id: `test-${Date.now()}`,
        content: 'Sample live update: India wins the thrilling cricket match backed by sports science!',
        author: { name: user?.name || 'Demo', username: user?.username || 'demo' },
      },
      user?.keywordNotificationsEnabled
    );
  };

  if (loading) {
    return <div className="p-8 text-center text-slate-500 text-sm">Loading profile...</div>;
  }

  if (!profile) {
    return <div className="p-8 text-center text-slate-500 text-sm">Profile not found.</div>;
  }

  const isFollowing = profile.followers?.some((f) => String(f._id || f) === String(user?._id));
  const currentLangObj = LANGUAGES.find((l) => l.code === language) || LANGUAGES[0];

  const getDeviceIcon = (cat) => {
    if (cat === 'mobile') return <Smartphone className="w-4 h-4 text-amber-400" />;
    if (cat === 'laptop') return <Laptop className="w-4 h-4 text-sky-400" />;
    return <Monitor className="w-4 h-4 text-emerald-400" />;
  };

  return (
    <div>
      {/* Cover Banner */}
      <div className="h-36 sm:h-44 bg-gradient-to-r from-sky-900 via-indigo-900 to-slate-900 relative" />

      {/* Profile Header */}
      <div className="px-4 pb-4 border-b border-xborder">
        <div className="flex items-end justify-between -mt-12 sm:-mt-14 mb-3">
          <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full border-4 border-black bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center text-3xl font-extrabold text-white">
            {profile.name?.charAt(0)?.toUpperCase()}
          </div>

          {!isOwnProfile ? (
            <button
              onClick={handleFollowToggle}
              className={`px-5 py-2 rounded-full text-sm font-bold transition ${
                isFollowing
                  ? 'border border-xborder text-white hover:border-red-500 hover:text-red-400'
                  : 'bg-white text-black hover:bg-slate-200'
              }`}
            >
              {isFollowing ? t('unfollow') : t('follow')}
            </button>
          ) : (
            <Link
              to="/subscriptions"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-xborder hover:bg-white/5 text-xs font-bold text-white"
            >
              <Sparkles className="w-3.5 h-3.5 text-xblue" />
              Plan: <span className="uppercase text-xblue">{profile.subscriptionPlan}</span>
            </Link>
          )}
        </div>

        <h1 className="text-xl font-extrabold text-white">{profile.name}</h1>
        <div className="text-sm text-slate-400">@{profile.username}</div>
        <p className="mt-2 text-sm text-slate-200">{profile.bio}</p>

        <div className="flex items-center gap-4 mt-3 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5" />
            Joined {new Date(profile.createdAt).toLocaleDateString()}
          </span>
          <span>
            <strong className="text-white">{profile.following?.length || 0}</strong> Following
          </span>
          <span>
            <strong className="text-white">{profile.followers?.length || 0}</strong> Followers
          </span>
        </div>
      </div>

      {/* Profile Navigation Tabs */}
      <div className="grid grid-cols-3 border-b border-xborder text-xs sm:text-sm font-bold">
        <button
          onClick={() => setActiveTab('posts')}
          className={`py-3.5 relative hover:bg-white/5 ${
            activeTab === 'posts' ? 'text-white' : 'text-slate-500'
          }`}
        >
          {t('tweets')} ({tweets.length})
          {activeTab === 'posts' && (
            <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-12 h-1 rounded-full bg-xblue" />
          )}
        </button>

        {isOwnProfile && (
          <>
            <button
              onClick={() => setActiveTab('login-history')}
              className={`py-3.5 relative hover:bg-white/5 ${
                activeTab === 'login-history' ? 'text-white' : 'text-slate-500'
              }`}
            >
              {t('loginHistory')}
              {activeTab === 'login-history' && (
                <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-12 h-1 rounded-full bg-xblue" />
              )}
            </button>

            <button
              onClick={() => setActiveTab('settings')}
              className={`py-3.5 relative hover:bg-white/5 ${
                activeTab === 'settings' ? 'text-white' : 'text-slate-500'
              }`}
            >
              {t('notifications')} &amp; {t('language')}
              {activeTab === 'settings' && (
                <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-12 h-1 rounded-full bg-xblue" />
              )}
            </button>
          </>
        )}
      </div>

      {/* Tab 1: User Tweets */}
      {activeTab === 'posts' && (
        <div>
          {tweets.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-sm">No posts yet.</div>
          ) : (
            tweets.map((tweet) => (
              <TweetCard
                key={tweet._id}
                tweet={tweet}
                onDelete={(id) => setTweets((prev) => prev.filter((item) => item._id !== id))}
              />
            ))
          )}
        </div>
      )}

      {/* Tab 2: Login History (Task 3: Browser, OS, Device Category, IP Address) */}
      {activeTab === 'login-history' && isOwnProfile && (
        <div className="p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <Shield className="w-4 h-4 text-sky-400" />
            <span>Session &amp; Device Login History</span>
          </div>
          <p className="text-xs text-slate-400">
            Tracks every login attempt including Browser Type, Operating System, Device Category (Desktop, Laptop, or Mobile), and IP Address.
          </p>

          <div className="overflow-x-auto rounded-2xl border border-xborder bg-xdark">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-xborder text-slate-400 bg-black/40">
                <tr>
                  <th className="p-3">Device Category</th>
                  <th className="p-3">Browser</th>
                  <th className="p-3">OS</th>
                  <th className="p-3">IP Address</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-xborder text-slate-200">
                {loginHistory.map((item) => (
                  <tr key={item._id}>
                    <td className="p-3">
                      <span className="inline-flex items-center gap-1.5 capitalize font-semibold">
                        {getDeviceIcon(item.deviceCategory)}
                        {item.deviceCategory}
                      </span>
                    </td>
                    <td className="p-3 font-medium">{item.browser}</td>
                    <td className="p-3 text-slate-300">{item.os}</td>
                    <td className="p-3 font-mono text-sky-400">{item.ipAddress}</td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          item.status === 'success'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-red-500/20 text-red-300'
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="p-3 text-slate-400 whitespace-nowrap">
                      {new Date(item.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Keyword Notifications Toggle (Task 5) & Language Switcher (Task 6) */}
      {activeTab === 'settings' && isOwnProfile && (
        <div className="p-4 space-y-4">
          {/* Task 5: Browser Notification Toggle */}
          <div className="p-4 rounded-2xl bg-xdark border border-xborder space-y-3">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <Bell className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-bold text-white">{t('keywordNotificationsTitle')}</h3>
                  <p className="text-xs text-slate-400 mt-1">{t('keywordNotificationsDesc')}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleToggleNotifications}
                className={`w-12 h-6 rounded-full transition p-1 shrink-0 ${
                  user?.keywordNotificationsEnabled ? 'bg-xblue' : 'bg-slate-700'
                }`}
                aria-label="Toggle Keyword Browser Notifications"
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white transition-transform ${
                    user?.keywordNotificationsEnabled ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-xborder text-xs">
              <span className="text-slate-400">
                Status:{' '}
                <strong className={user?.keywordNotificationsEnabled ? 'text-emerald-400' : 'text-slate-400'}>
                  {user?.keywordNotificationsEnabled ? 'Enabled' : 'Disabled'}
                </strong>
              </span>
              <button
                type="button"
                disabled={!user?.keywordNotificationsEnabled}
                onClick={handleTestNotificationPopup}
                className="px-3 py-1 rounded-full bg-sky-500/20 text-sky-300 font-semibold hover:bg-sky-500/30 disabled:opacity-40"
              >
                Test Popup Notification
              </button>
            </div>
          </div>

          {/* Task 6: Multi-Language Preference Card */}
          <div className="p-4 rounded-2xl bg-xdark border border-xborder flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <Globe className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-bold text-white">
                  {t('language')}: <span className="text-sky-400">{currentLangObj.native} ({currentLangObj.label})</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Supports English, Spanish, Hindi, Portuguese, Chinese (Mobile OTP) &amp; French (Email OTP).
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={openLanguageModal}
              className="px-4 py-2 rounded-full bg-xblue hover:bg-xbluehover text-white text-xs font-bold shrink-0"
            >
              {t('switchLanguage')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
