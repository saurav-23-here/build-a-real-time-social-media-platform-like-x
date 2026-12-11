import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Sparkles, Clock, Bell } from 'lucide-react';
import api from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';

export default function RightPanel() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    api
      .get('/users/suggestions')
      .then((res) => setSuggestions(res.data.users || []))
      .catch(() => {});
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/explore?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const trends = [
    { category: 'Sports • Keyword Alert Active', tag: 'cricket', posts: '14.2K posts' },
    { category: 'Technology • Keyword Alert Active', tag: 'science', posts: '28.9K posts' },
    { category: 'Development • Trending', tag: '#MERNStack', posts: '9,420 posts' },
    { category: 'Real-Time • Platform', tag: '#AudioTweets', posts: '5,110 posts' },
  ];

  return (
    <aside className="hidden lg:block w-80 xl:w-96 pl-6 pr-4 py-3 space-y-4 sticky top-0 h-screen overflow-y-auto">
      {/* Search Bar */}
      <form onSubmit={handleSearch} className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-4 top-3.5" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={t('searchPlaceholder')}
          className="w-full pl-11 pr-4 py-2.5 rounded-full bg-xdark border border-transparent focus:border-xblue focus:bg-black text-sm text-white placeholder-slate-500 focus:outline-none"
        />
      </form>

      {/* Active Feature Windows Card */}
      <div className="p-4 rounded-2xl bg-xdark border border-xborder space-y-2.5">
        <div className="flex items-center gap-2 font-bold text-white text-sm">
          <Clock className="w-4 h-4 text-sky-400" />
          <span>IST Active Feature Windows</span>
        </div>
        <div className="text-xs text-slate-300 space-y-1.5">
          <div className="flex justify-between">
            <span className="text-slate-400">Payments (Subscriptions):</span>
            <span className="font-mono text-emerald-400">10:00 – 11:00 AM IST</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Mobile Login Access:</span>
            <span className="font-mono text-amber-400">10:00 AM – 01:00 PM IST</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Audio Tweet Uploads:</span>
            <span className="font-mono text-sky-400">02:00 – 07:00 PM IST</span>
          </div>
        </div>
      </div>

      {/* Keyword Notification Status */}
      <div className="p-4 rounded-2xl bg-xdark border border-xborder flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Bell className={`w-5 h-5 ${user?.keywordNotificationsEnabled ? 'text-sky-400' : 'text-slate-500'}`} />
          <div>
            <div className="text-xs font-bold text-white">Keyword Alerts</div>
            <div className="text-[11px] text-slate-400">"cricket" & "science"</div>
          </div>
        </div>
        <Link
          to={`/profile/${user?.username}`}
          className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
            user?.keywordNotificationsEnabled
              ? 'bg-emerald-500/20 text-emerald-300'
              : 'bg-slate-700 text-slate-300'
          }`}
        >
          {user?.keywordNotificationsEnabled ? 'Enabled' : 'Disabled'}
        </Link>
      </div>

      {/* Trending Box */}
      <div className="p-4 rounded-2xl bg-xdark border border-xborder space-y-3">
        <h3 className="font-extrabold text-base text-white">{t('trendingTitle')}</h3>
        {trends.map((item) => (
          <Link
            key={item.tag}
            to={`/explore?q=${encodeURIComponent(item.tag.replace('#', ''))}`}
            className="block hover:bg-white/5 -mx-2 px-2 py-1.5 rounded-xl transition"
          >
            <div className="text-[11px] text-slate-400">{item.category}</div>
            <div className="font-bold text-sm text-white">{item.tag}</div>
            <div className="text-[11px] text-slate-500">{item.posts}</div>
          </Link>
        ))}
      </div>

      {/* Who to follow */}
      {suggestions.length > 0 && (
        <div className="p-4 rounded-2xl bg-xdark border border-xborder space-y-3">
          <h3 className="font-extrabold text-base text-white">{t('whoToFollow')}</h3>
          {suggestions.map((s) => (
            <div key={s._id} className="flex items-center justify-between gap-2">
              <Link to={`/profile/${s.username}`} className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-full bg-sky-600 flex items-center justify-center font-bold text-sm text-white shrink-0">
                  {s.name?.charAt(0)?.toUpperCase()}
                </div>
                <div className="truncate">
                  <div className="text-sm font-bold text-white truncate">{s.name}</div>
                  <div className="text-xs text-slate-400 truncate">@{s.username}</div>
                </div>
              </Link>
              <Link
                to={`/profile/${s.username}`}
                className="px-3.5 py-1.5 rounded-full bg-white text-black text-xs font-bold hover:bg-slate-200 shrink-0"
              >
                View
              </Link>
            </div>
          ))}
        </div>
      )}

      {/* Upgrade Callout */}
      <div className="p-4 rounded-2xl bg-gradient-to-br from-sky-950 to-slate-900 border border-sky-800/50 space-y-2">
        <div className="flex items-center gap-1.5 text-sky-400 font-bold text-sm">
          <Sparkles className="w-4 h-4" />
          <span>Unlock Higher Tweet Limits</span>
        </div>
        <p className="text-xs text-slate-300">
          Bronze (₹100 • 3 tweets), Silver (₹300 • 5 tweets), Gold (₹1000 • Unlimited).
        </p>
        <Link
          to="/subscriptions"
          className="inline-block px-4 py-1.5 rounded-full bg-xblue hover:bg-xbluehover text-white text-xs font-bold"
        >
          {t('upgradePlan')}
        </Link>
      </div>
    </aside>
  );
}
