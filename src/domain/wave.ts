/**
 * La vague du dimanche : où il est dimanche 11h sur la Terre, du premier au dernier contact,
 * et comment la rejouer en une minute. Aucun fuseau n'est jamais affiché.
 */
import type { City } from './cities';
import type { ContactWave } from './contacts';
import { CONTACT_DURATION_MS, CONTACT_HOUR, wallTimeToEpoch } from './time';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;

/** Rythme de la vague rejouée, en secondes : arrivée, temps minimal par contact, et supplément par heure écoulée. */
const INTRO = 1.6;
const PER_CONTACT = 1.1;
const PER_HOUR = 1.2;

export interface SundayWave {
  /** Ce dimanche, à minuit (date civile, sans lieu). */
  sunday: number;
  /** Les moments de contact, du premier au dernier. La première ville de chaque liste est mise en avant. */
  contacts: ContactWave[];
  from: number;
  to: number;
  /** Durée de la vague rejouée (secondes). */
  duration: number;
  /** Points de passage [secondes de lecture, instant réel]. */
  keys: readonly (readonly [number, number])[];
}

/** Instant où il est 11h00 ce dimanche-là dans une zone. */
export function contactOnSunday(sunday: number, timeZone: string): number {
  const d = new Date(sunday);
  return wallTimeToEpoch(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), CONTACT_HOUR, 0, timeZone);
}

/** Le dimanche en cours tant que son dernier contact n'est pas fini, sinon le suivant. */
export function waveSunday(cities: readonly City[], now: number): number {
  const d = new Date(now);
  const midnight = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const sunday = midnight + ((7 - d.getUTCDay()) % 7) * DAY;
  if (now < sunday + CONTACT_HOUR * HOUR) return sunday;
  const zones = new Set(cities.map((c) => c.timeZone));
  const end = Math.max(...[...zones].map((z) => contactOnSunday(sunday, z))) + CONTACT_DURATION_MS;
  return now < end ? sunday : sunday + WEEK;
}

/**
 * Ordre d'affichage des villes d'un même moment : ma ville d'abord, sinon un tour de rôle qui
 * avance d'une ville chaque dimanche. Le second nom vient si possible d'un autre pays.
 */
export function inTurn(cities: readonly City[], sunday: number, homeId?: string): City[] {
  const k = Math.round(sunday / WEEK) % cities.length;
  const turn = [...cities.slice(k), ...cities.slice(0, k)];
  const head = turn.find((c) => c.id === homeId) ?? turn[0];
  if (!head) return [];
  const rest = turn.filter((c) => c !== head);
  const second = rest.find((c) => c.country !== head.country) ?? rest[0];
  return second ? [head, second, ...rest.filter((c) => c !== second)] : [head];
}

export function buildSundayWave(cities: readonly City[], sunday: number, homeId?: string): SundayWave {
  const startOf = new Map<string, number>();
  const groups = new Map<number, City[]>();
  for (const city of cities) {
    const start = startOf.get(city.timeZone) ?? contactOnSunday(sunday, city.timeZone);
    startOf.set(city.timeZone, start);
    const list = groups.get(start);
    if (list) list.push(city);
    else groups.set(start, [city]);
  }
  const contacts = [...groups].sort((a, b) => a[0] - b[0]).map(([start, list]) => ({ start, cities: inTurn(list, sunday, homeId) }));
  const first = contacts[0]?.start ?? sunday;
  const from = first - HOUR;
  const to = (contacts[contacts.length - 1]?.start ?? sunday) + CONTACT_DURATION_MS;

  // Chaque contact reste un moment à l'écran, même quand deux pays se suivent de peu.
  const keys: [number, number][] = [
    [0, from],
    [INTRO, first],
  ];
  let position = INTRO;
  contacts.forEach((c, i) => {
    const next = contacts[i + 1]?.start ?? to;
    position += PER_CONTACT + ((next - c.start) / HOUR) * PER_HOUR;
    keys.push([position, next]);
  });
  return { sunday, contacts, from, to, duration: position, keys };
}

function interpolate(keys: SundayWave['keys'], x: number, a: 0 | 1, b: 0 | 1): number {
  let i = 1;
  while (i < keys.length - 1 && keys[i]![a] < x) i++;
  const p = keys[i - 1]!;
  const q = keys[i]!;
  const k = Math.min(1, Math.max(0, (x - p[a]) / (q[a] - p[a])));
  return p[b] + (q[b] - p[b]) * k;
}

/** Instant réel affiché à la seconde `position` de la lecture, et l'inverse. */
export const waveTimeAt = (wave: SundayWave, position: number): number => interpolate(wave.keys, position, 0, 1);
export const wavePositionAt = (wave: SundayWave, time: number): number => interpolate(wave.keys, time, 1, 0);

/** Longitude (degrés) où le soleil marque 11h : le trait doré. Décroît de l'est vers l'ouest. */
export const waveLongitude = (wave: SundayWave, time: number): number => (CONTACT_HOUR - (time - wave.sunday) / HOUR) * 15;
/** Instant où le trait doré passe à cette longitude, borné à la vague. */
export const waveTimeAtLongitude = (wave: SundayWave, lon: number): number =>
  Math.max(wave.from, Math.min(wave.to, wave.sunday + (CONTACT_HOUR - lon / 15) * HOUR));
