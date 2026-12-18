import { type Locale, getLocales } from 'expo-localization';
import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from './locales/en.json';
import es from './locales/es.json';
import fr from './locales/fr.json';
import ja from './locales/ja.json';
import ko from './locales/ko.json';
import { DEFAULT_LANGUAGE, LANGUAGES, type Language, isLanguage } from './languages';

export const resources = {
  fr: { translation: fr },
  en: { translation: en },
  es: { translation: es },
  ja: { translation: ja },
  ko: { translation: ko },
} as const;

/** Première langue de la liste que l'app connaît, sinon le français. */
export function pickLanguage(locales: readonly Locale[]): Language {
  for (const locale of locales) {
    const code = locale.languageCode?.toLowerCase();
    if (isLanguage(code)) return code;
  }
  return DEFAULT_LANGUAGE;
}

/** Langue du téléphone (ou celle choisie pour l'app dans les Réglages du système). */
export function detectDeviceLanguage(): Language {
  return pickLanguage(getLocales());
}

const i18n = createInstance();

void i18n.use(initReactI18next).init({
  resources,
  lng: detectDeviceLanguage(),
  fallbackLng: DEFAULT_LANGUAGE,
  supportedLngs: LANGUAGES,
  interpolation: { escapeValue: false },
  returnNull: false,
});

export default i18n;
