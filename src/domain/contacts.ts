import type { City } from './cities';
import { CONTACT_DURATION_MS, isLive, nextSundayContact } from './time';

/** Un moment de contact et les villes qui le partagent. */
export interface ContactWave {
  start: number;
  cities: City[];
}

/** Regroupe les villes par instant de leur prochain dimanche 11h00, du plus proche au plus lointain. */
export function contactWaves(cities: readonly City[], now: number): ContactWave[] {
  const groups = new Map<number, City[]>();
  for (const city of cities) {
    const start = nextSundayContact(city.timeZone, now);
    const list = groups.get(start);
    if (list) list.push(city);
    else groups.set(start, [city]);
  }
  return [...groups].sort((a, b) => a[0] - b[0]).map(([start, list]) => ({ start, cities: list }));
}

export const liveWaves = (waves: ContactWave[], now: number): ContactWave[] => waves.filter((w) => isLive(w.start, now));

export const upcomingWaves = (waves: ContactWave[], now: number): ContactWave[] => waves.filter((w) => w.start > now);

/** Fenêtre de la « vague du dimanche » pour la rejouer en accéléré. */
export function sundayWaveWindow(cities: readonly City[], now: number): { from: number; to: number } | null {
  const waves = contactWaves(cities, now - CONTACT_DURATION_MS);
  const first = waves[0];
  const last = waves[waves.length - 1];
  if (!first || !last) return null;
  return { from: first.start - 60 * 60_000, to: last.start + 90 * 60_000 };
}
