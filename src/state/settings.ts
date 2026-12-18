import type { Language } from '@/i18n/languages';

/** Préférences de l'utilisateur, gardées sur le téléphone. */
export interface Settings {
  /** Langue choisie, ou null = langue du téléphone. */
  language: Language | null;
  /** Ville choisie, ou null = automatique (fuseau du téléphone). */
  homeCityId: string | null;
  notifyLocal: boolean;
  notifyJapan: boolean;
  notifyPlanetary: boolean;
  notifyCountries: boolean;
  followedCityIds: string[];
  /** Minutes d'avance du rappel (0 = à l'heure pile). */
  advanceMinutes: AdvanceMinutes;
  meditationMinutes: MeditationMinutes;
  meditationKeepAwake: boolean;
}

export const ADVANCE_OPTIONS = [0, 5, 10, 15, 30, 60] as const;
export type AdvanceMinutes = (typeof ADVANCE_OPTIONS)[number];

export const MEDITATION_OPTIONS = [5, 10, 15, 20] as const;
export type MeditationMinutes = (typeof MEDITATION_OPTIONS)[number];

export const DEFAULT_SETTINGS: Settings = {
  language: null,
  homeCityId: null,
  notifyLocal: true,
  notifyJapan: true,
  notifyPlanetary: true,
  notifyCountries: false,
  followedCityIds: [],
  advanceMinutes: 10,
  meditationMinutes: 10,
  meditationKeepAwake: true,
};
