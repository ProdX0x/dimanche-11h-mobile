import citiesData from '@/data/cities.json';
import { JAPAN_TIME_ZONE, upcomingSundayContacts, zonedParts } from '../time';

/**
 * Contrôle des heures sur l'appareil lui-même.
 *
 * Le téléphone calcule les heures avec son propre moteur (Hermes) et ses propres règles d'heure d'été.
 * On recalcule ici, pour chaque ville et chaque dimanche de 2026 à 2030 :
 *  - l'instant de « dimanche 11h00 » dans la ville (contact local) ;
 *  - l'heure qu'il est dans la ville quand il est dimanche 11h00 au Japon (avec Raël).
 * Chaque ville donne une empreinte, comparée à celle calculée et vérifiée sur ordinateur (expected.json).
 */

interface RawCity {
  id: string;
  timeZone: string;
}

/** 1er janvier 2026, minuit au Japon : point de départ du contrôle. */
const FROM = Date.UTC(2025, 11, 31, 15, 0, 0);
/** 5 années de dimanches. */
export const SUNDAYS = 261;

/** Empreinte FNV-1a 32 bits, la même sur tous les moteurs JavaScript. */
function fnv1a(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

/** Empreinte des heures d'une ville sur toute la période. */
export function cityFingerprint(timeZone: string, japanSundays: readonly number[]): string {
  const local = upcomingSundayContacts(timeZone, FROM, SUNDAYS).map((t) => t / 60_000);
  const withRael = japanSundays.map((t) => {
    const p = zonedParts(t, timeZone);
    return `${p.weekday}${p.hour}:${p.minute}`;
  });
  return fnv1a(`${local.join(',')}|${withRael.join(',')}`);
}

/** Empreintes de toutes les villes (y compris celles des pays sans membre). */
export function computeFingerprints(): Record<string, string> {
  const japan = upcomingSundayContacts(JAPAN_TIME_ZONE, FROM, SUNDAYS);
  const out: Record<string, string> = {};
  for (const c of citiesData as RawCity[]) {
    try {
      out[c.id] = cityFingerprint(c.timeZone, japan);
    } catch {
      out[c.id] = 'erreur';
    }
  }
  return out;
}

export interface TimeCheckResult {
  cities: number;
  contacts: number;
  mismatches: string[];
}

/** Compare les empreintes du téléphone à celles attendues. */
export function runTimeCheck(expected: Record<string, string>): TimeCheckResult {
  const actual = computeFingerprints();
  const ids = Object.keys(expected);
  return {
    cities: ids.length,
    contacts: ids.length * SUNDAYS * 2,
    mismatches: ids.filter((id) => actual[id] !== expected[id]),
  };
}
