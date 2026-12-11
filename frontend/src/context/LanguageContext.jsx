import React, { createContext, useContext, useEffect, useState } from 'react';
import { translations } from '../i18n/translations';
import { useAuth } from './AuthContext';

const LanguageContext = createContext(null);

export const LanguageProvider = ({ children }) => {
  const { user, updateUser } = useAuth();
  const [language, setLanguage] = useState(() => localStorage.getItem('x_lang') || 'en');
  const [isLanguageModalOpen, setIsLanguageModalOpen] = useState(false);

  useEffect(() => {
    if (user?.preferredLanguage && translations[user.preferredLanguage]) {
      setLanguage(user.preferredLanguage);
      localStorage.setItem('x_lang', user.preferredLanguage);
    }
  }, [user?.preferredLanguage]);

  const applyVerifiedLanguage = (langCode) => {
    if (translations[langCode]) {
      setLanguage(langCode);
      localStorage.setItem('x_lang', langCode);
      updateUser({ preferredLanguage: langCode });
    }
  };

  const t = (key) => {
    return translations[language]?.[key] || translations.en[key] || key;
  };

  return (
    <LanguageContext.Provider
      value={{
        language,
        t,
        applyVerifiedLanguage,
        isLanguageModalOpen,
        openLanguageModal: () => setIsLanguageModalOpen(true),
        closeLanguageModal: () => setIsLanguageModalOpen(false),
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
