import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import enTranslation from './locales/en.json';
import arTranslation from './locales/ar.json';

// Retrieve the language from localStorage if available, otherwise default to 'en'
const savedLanguage = localStorage.getItem('language') || 'en';

i18n
  .use(initReactI18next)
  .init({
    resources: {
      en: {
        translation: enTranslation,
      },
      ar: {
        translation: arTranslation,
      },
    },
    lng: savedLanguage, // Current language
    fallbackLng: 'en', // Fallback if a key is missing in the current language
    interpolation: {
      escapeValue: false, // React already safes from XSS
    },
  });

export default i18n;
