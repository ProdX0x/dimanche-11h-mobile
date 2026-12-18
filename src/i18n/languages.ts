export const LANGUAGES = ['fr', 'en', 'es', 'ja', 'ko'] as const;
export type Language = (typeof LANGUAGES)[number];

export const DEFAULT_LANGUAGE: Language = 'fr';

/** Nom de chaque langue dans sa propre langue (sélecteur des réglages). */
export const LANGUAGE_NAMES: Record<Language, string> = {
  fr: 'Français',
  en: 'English',
  es: 'Español',
  ja: '日本語',
  ko: '한국어',
};

/** Locale utilisée pour les dates et le tri. */
export const LOCALES: Record<Language, string> = {
  fr: 'fr-FR',
  en: 'en-GB',
  es: 'es-ES',
  ja: 'ja-JP',
  ko: 'ko-KR',
};

export const isLanguage = (value: unknown): value is Language =>
  typeof value === 'string' && (LANGUAGES as readonly string[]).includes(value);
