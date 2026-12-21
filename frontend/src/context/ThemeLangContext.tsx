import React, { createContext, useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

export type Theme = 'light' | 'dark';
export type Language = 'en' | 'ar';

interface ThemeLangContextType {
  theme: Theme;
  language: Language;
  toggleTheme: () => void;
  setThemeMode: (mode: Theme) => void;
  changeLanguage: (lang: Language) => void;
}

const ThemeLangContext = createContext<ThemeLangContextType | undefined>(undefined);

export const ThemeLangProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { i18n } = useTranslation();

  const [theme, setTheme] = useState<Theme>(() => {
    const savedTheme = localStorage.getItem('theme') as Theme | null;
    if (savedTheme === 'light' || savedTheme === 'dark') return savedTheme;
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  });

  const [language, setLanguage] = useState<Language>(() => {
    const savedLang = localStorage.getItem('language') as Language | null;
    return savedLang === 'ar' || savedLang === 'en' ? savedLang : 'en';
  });

  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  useEffect(() => {
    const root = window.document.documentElement;
    root.setAttribute('lang', language);
    root.setAttribute('dir', language === 'ar' ? 'rtl' : 'ltr');
    i18n.changeLanguage(language);
    localStorage.setItem('language', language);
  }, [language, i18n]);

  const toggleTheme = () => {
    setTheme((prevTheme) => (prevTheme === 'light' ? 'dark' : 'light'));
  };

  const setThemeMode = (mode: Theme) => {
    setTheme(mode);
  };

  const changeLanguage = (lang: Language) => {
    setLanguage(lang);
  };

  return (
    <ThemeLangContext.Provider value={{ theme, language, toggleTheme, setThemeMode, changeLanguage }}>
      {children}
    </ThemeLangContext.Provider>
  );
};

export const useThemeLang = () => {
  const context = useContext(ThemeLangContext);
  if (context === undefined) {
    throw new Error('useThemeLang must be used within a ThemeLangProvider');
  }
  return context;
};
