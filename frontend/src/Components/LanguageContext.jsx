import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import en from '../locales/en.json';
import fr from '../locales/fr.json';

const translations = { en, fr };

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => {
    const saved = localStorage.getItem('appLanguage');
    if (saved === 'fr' || saved === 'en') {
      return saved;
    }
    // Check browser preference
    if (
      typeof navigator !== 'undefined' &&
      navigator.language &&
      navigator.language.toLowerCase().startsWith('fr')
    ) {
      return 'fr';
    }
    return 'en'; // default to English
  });

  useEffect(() => {
    localStorage.setItem('appLanguage', language);
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('lang', language);
    }
  }, [language]);

  const setLanguage = useCallback((lang) => {
    if (lang === 'fr' || lang === 'en') {
      setLanguageState(lang);
    }
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => (prev === 'fr' ? 'en' : 'fr'));
  }, []);

  // Translation lookup with fallback and interpolation
  const t = useCallback((path, params = {}) => {
    const currentDict = translations[language] || translations.en;
    const fallbackDict = translations.en;

    const keys = path.split('.');
    
    let result = keys.reduce((acc, k) => (acc && acc[k] !== undefined ? acc[k] : null), currentDict);
    
    if (result === null || result === undefined) {
      result = keys.reduce((acc, k) => (acc && acc[k] !== undefined ? acc[k] : null), fallbackDict);
    }

    if (result === null || result === undefined) {
      return path; // Fallback to path key itself
    }

    if (typeof result === 'string') {
      // Interpolate parameters, e.g. {count}, {days}, {{days}}
      return Object.entries(params).reduce((str, [paramKey, paramVal]) => {
        return str
          .replaceAll(`{${paramKey}}`, String(paramVal))
          .replaceAll(`{{${paramKey}}}`, String(paramVal));
      }, result);
    }

    return result;
  }, [language]);

  const value = useMemo(() => ({
    language,
    setLanguage,
    toggleLanguage,
    t,
  }), [language, setLanguage, toggleLanguage, t]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
