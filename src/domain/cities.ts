import citiesData from '@/data/cities.json';
import countriesData from '@/data/countries.json';
import type { Language } from '@/i18n/languages';
import { JAPAN_TIME_ZONE, isValidTimeZone } from './time';

export interface City {
  id: string;
  /** Code pays ISO (ex. « FR »). */
  country: string;
  /** Fuseau interne, jamais affiché. */
  timeZone: string;
  names: Record<Language, string>;
  lat?: number;
  lon?: number;
  /**
   * false = pays sans membre : la ville est invisible sur la carte et dans les listes,
   * mais reste dans la recherche, « Ma ville » et « Ajouter une ville ».
   */
  hasMembers: boolean;
}

export const RAEL_CITY_ID = 'okinawa';

export const ALL_CITIES: readonly City[] = (citiesData as City[]).filter((c) => isValidTimeZone(c.timeZone));
export const VISIBLE_CITIES: readonly City[] = ALL_CITIES.filter((c) => c.hasMembers);

const byId = new Map(ALL_CITIES.map((c) => [c.id, c]));
export const getCity = (id: string | null | undefined): City | undefined => (id ? byId.get(id) : undefined);

const countries = countriesData as Record<string, Record<Language, string>>;

export const cityName = (city: City, lang: Language): string => city.names[lang] || city.names.fr;

export const countryName = (city: City, lang: Language): string => countries[city.country]?.[lang] ?? city.country;

export const isJapan = (city: City): boolean => city.timeZone === JAPAN_TIME_ZONE;

/** Texte sans accents ni majuscules, pour la recherche. */
export const normalize = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const searchIndex = new Map(
  ALL_CITIES.map((c) => [c.id, normalize([...Object.values(c.names), ...Object.values(countries[c.country] ?? {})].join(' '))]),
);

export const matchesSearch = (city: City, query: string): boolean => !query || (searchIndex.get(city.id) ?? '').includes(normalize(query));

export function sortCities(cities: readonly City[], lang: Language, locale: string): City[] {
  return [...cities].sort((a, b) => cityName(a, lang).localeCompare(cityName(b, lang), locale));
}

/** Ville proposée par défaut : celle qui partage le fuseau de l'appareil (hors Japon si possible). */
export function cityForTimeZone(timeZone: string | null): City | undefined {
  if (!timeZone) return undefined;
  return (
    ALL_CITIES.find((c) => c.timeZone === timeZone && c.id !== 'tokyo' && c.id !== RAEL_CITY_ID) ??
    ALL_CITIES.find((c) => c.timeZone === timeZone)
  );
}
