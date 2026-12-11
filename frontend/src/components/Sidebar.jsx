import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Home, Compass, CreditCard, User, LogOut, Globe, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { LANGUAGES } from '../i18n/translations';

export default function Sidebar() {
  const { user, logout } = useAuth();
  const { t, language, openLanguageModal } = useLanguage();
  const navigate = useNavigate();

  const currentLangObj = LANGUAGES.find((l) => l.code === language) || LANGUAGES[0];

  const navItems = [
    { to: '/', icon: Home, label: t('home') },
    { to: '/explore', icon: Compass, label: t('explore') },
    { to: '/subscriptions', icon: CreditCard, label: t('subscriptions') },
    { to: `/profile/${user?.username}`, icon: User, label: t('profile') },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <>
      {/* Desktop & Tablet Left Sidebar */}
      <aside className="hidden sm:flex flex-col justify-between w-20 xl:w-64 h-screen sticky top-0 px-2 xl:px-4 py-4 border-r border-xborder">
        <div className="space-y-2">
          {/* X Brand Logo */}
          <NavLink
            to="/"
            className="w-12 h-12 rounded-full flex items-center justify-center hover:bg-white/10 transition mb-2"
          >
            <svg viewBox="0 0 24 24" className="w-7 h-7 fill-white">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
          </NavLink>

          <nav className="space-y-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex items-center justify-center xl:justify-start gap-4 px-3.5 py-3 rounded-full text-lg transition ${
                    isActive ? 'font-bold text-white bg-white/10' : 'text-slate-300 hover:bg-white/10'
                  }`
                }
              >
                <item.icon className="w-6 h-6 shrink-0" />
                <span className="hidden xl:inline">{item.label}</span>
              </NavLink>
            ))}

            {/* Language Switcher Button (Task 6) */}
            <button
              onClick={openLanguageModal}
              className="w-full flex items-center justify-center xl:justify-start gap-4 px-3.5 py-3 rounded-full text-lg text-slate-300 hover:bg-white/10 transition"
              title={t('switchLanguage')}
            >
              <Globe className="w-6 h-6 shrink-0 text-sky-400" />
              <span className="hidden xl:inline truncate">
                {t('language')}: <strong className="text-sky-400">{currentLangObj.native}</strong>
              </span>
            </button>
          </nav>

          {/* Plan Quota Pill */}
          <div className="hidden xl:block mt-4 p-3.5 rounded-2xl bg-xdark border border-xborder">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-slate-400">{t('currentPlan')}</span>
              <span className="px-2 py-0.5 rounded-full bg-xblue/20 text-xblue font-bold uppercase">
                {user?.subscriptionPlan || 'free'}
              </span>
            </div>
            <div className="text-xs text-slate-300">
              {t('tweetUsage')}:{' '}
              <strong>
                {user?.tweetsPostedCount || 0} / {user?.tweetLimit === -1 ? t('unlimited') : user?.tweetLimit || 1}
              </strong>
            </div>
            <NavLink
              to="/subscriptions"
              className="mt-2.5 w-full inline-flex items-center justify-center gap-1.5 py-1.5 rounded-full bg-xblue hover:bg-xbluehover text-white text-xs font-bold transition"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {t('upgradePlan')}
            </NavLink>
          </div>
        </div>

        {/* Bottom User Profile & Logout */}
        <div className="space-y-2">
          <div className="flex items-center justify-center xl:justify-between p-2.5 rounded-full hover:bg-white/10 transition">
            <NavLink to={`/profile/${user?.username}`} className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center font-bold text-white shrink-0">
                {user?.name?.charAt(0)?.toUpperCase() || 'U'}
              </div>
              <div className="hidden xl:block truncate">
                <div className="text-sm font-bold text-white truncate">{user?.name}</div>
                <div className="text-xs text-slate-400 truncate">@{user?.username}</div>
              </div>
            </NavLink>
            <button
              onClick={handleLogout}
              title={t('logout')}
              className="hidden xl:flex p-2 rounded-full text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="sm:hidden fixed bottom-0 inset-x-0 z-40 bg-black/95 backdrop-blur border-t border-xborder flex items-center justify-around py-2 px-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 p-1.5 rounded-xl text-[11px] ${
                isActive ? 'text-xblue font-bold' : 'text-slate-400'
              }`
            }
          >
            <item.icon className="w-5 h-5" />
            <span>{item.label}</span>
          </NavLink>
        ))}
        <button
          onClick={openLanguageModal}
          className="flex flex-col items-center gap-0.5 p-1.5 rounded-xl text-[11px] text-sky-400"
        >
          <Globe className="w-5 h-5" />
          <span>{currentLangObj.code.toUpperCase()}</span>
        </button>
        <button
          onClick={handleLogout}
          className="flex flex-col items-center gap-0.5 p-1.5 rounded-xl text-[11px] text-red-400"
        >
          <LogOut className="w-5 h-5" />
          <span>{t('logout')}</span>
        </button>
      </nav>
    </>
  );
}
