import React, { createContext, useContext, useEffect, useState } from 'react';
import { CHENNAI_AREA_TAMIL_NAMES, DISTRICT_TAMIL_NAMES, TRANSLATIONS } from '../i18n/translations';

const LanguageContext = createContext(null);
const LANG_KEY = 'tn_road_safety_lang_v2';
const A11Y_KEY = 'tn_road_safety_a11y_v2';

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      return saved === 'ta' ? 'ta' : 'en';
    } catch {
      return 'en';
    }
  });

  const [a11y, setA11y] = useState(() => {
    try {
      const saved = localStorage.getItem(A11Y_KEY);
      return saved ? JSON.parse(saved) : { largeText: false, highContrast: false };
    } catch {
      return { largeText: false, highContrast: false };
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      // ignore
    }
    document.documentElement.lang = lang === 'ta' ? 'ta' : 'en';
  }, [lang]);

  useEffect(() => {
    try {
      localStorage.setItem(A11Y_KEY, JSON.stringify(a11y));
    } catch {
      // ignore
    }
    document.documentElement.classList.toggle('a11y-large-text', Boolean(a11y.largeText));
    document.documentElement.classList.toggle('a11y-high-contrast', Boolean(a11y.highContrast));
  }, [a11y]);

  const t = TRANSLATIONS[lang];

  function getLocalizedDistrictName(idOrName, englishName) {
    if (lang === 'ta') {
      if (DISTRICT_TAMIL_NAMES[idOrName]) return DISTRICT_TAMIL_NAMES[idOrName];
      if (CHENNAI_AREA_TAMIL_NAMES[englishName]) return CHENNAI_AREA_TAMIL_NAMES[englishName];
    }
    return englishName;
  }

  return (
    <LanguageContext.Provider
      value={{
        lang,
        setLang,
        toggleLang: () => setLang((l) => (l === 'en' ? 'ta' : 'en')),
        t,
        a11y,
        toggleLargeText: () => setA11y((p) => ({ ...p, largeText: !p.largeText })),
        toggleHighContrast: () => setA11y((p) => ({ ...p, highContrast: !p.highContrast })),
        getLocalizedDistrictName,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
