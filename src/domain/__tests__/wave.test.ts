import { describe, expect, it } from '@jest/globals';
import zones from '@/data/waveZones.json';
import { type City, VISIBLE_CITIES, getCity } from '../cities';
import {
  buildSundayWave,
  contactOnSunday,
  inTurn,
  wavePositionAt,
  waveSunday,
  waveTimeAt,
  waveTimeAtLongitude,
  waveLongitude,
} from '../wave';
import { isValidTimeZone, nextSundayContact, zonedParts } from '../time';

const WEEK = 7 * 86_400_000;
const SUNDAY = Date.UTC(2027, 0, 3);
const idsOf = (cities: readonly City[]) => cities.map((c) => c.id);

describe('dimanche de la vague', () => {
  it('garde le dimanche en cours jusqu’à la fin du dernier contact, puis passe au suivant', () => {
    const last = Math.max(...VISIBLE_CITIES.map((c) => contactOnSunday(SUNDAY, c.timeZone)));
    expect(waveSunday(VISIBLE_CITIES, Date.UTC(2026, 11, 31))).toBe(SUNDAY);
    expect(waveSunday(VISIBLE_CITIES, last + 29 * 60_000)).toBe(SUNDAY);
    expect(waveSunday(VISIBLE_CITIES, last + 30 * 60_000)).toBe(SUNDAY + WEEK);
  });
});

describe('vague du dimanche', () => {
  const wave = buildSundayWave(VISIBLE_CITIES, SUNDAY);

  it('place chaque ville visible une seule fois, à son dimanche 11h00, comme le reste de l’app', () => {
    const all = wave.contacts.flatMap((c) => c.cities);
    expect(idsOf(all).sort()).toEqual(idsOf(VISIBLE_CITIES).sort());
    for (const { start, cities } of wave.contacts)
      for (const c of cities) {
        expect(zonedParts(start, c.timeZone)).toMatchObject({ weekday: 0, hour: 11, minute: 0 });
        expect(start).toBe(nextSundayContact(c.timeZone, wave.from));
      }
  });

  it('suit la liste des villes : une ville retirée ou ajoutée change la vague', () => {
    const auckland = getCity('auckland')!;
    const without = buildSundayWave(
      VISIBLE_CITIES.filter((c) => c.id !== 'auckland'),
      SUNDAY,
    );
    expect(without.contacts.flatMap((c) => c.cities)).not.toContain(auckland);
    expect(without.contacts[0]!.start).toBeGreaterThan(wave.contacts[0]!.start);
  });

  it('avance sans jamais reculer, et retrouve la position d’un instant', () => {
    for (let p = 0; p < wave.duration; p += 0.5) expect(waveTimeAt(wave, p + 0.5)).toBeGreaterThan(waveTimeAt(wave, p));
    for (const c of wave.contacts) expect(waveTimeAt(wave, wavePositionAt(wave, c.start))).toBeCloseTo(c.start, -1);
    expect(wave.duration).toBeLessThan(90);
  });

  it('place le trait doré à l’endroit où l’on touche la carte', () => {
    for (const lon of [150, 60, 0, -75]) expect(waveLongitude(wave, waveTimeAtLongitude(wave, lon))).toBeCloseTo(lon);
  });
});

describe('ville mise en avant', () => {
  const group = ['dakar', 'abidjan', 'accra'].map((id) => getCity(id)!);
  it('montre chaque ville à son tour, une par dimanche', () => {
    const heads = [0, 1, 2].map((w) => inTurn(group, SUNDAY + w * WEEK)[0]!.id);
    expect(new Set(heads).size).toBe(3);
  });
  it('met toujours ma ville en premier', () => {
    for (const w of [0, 1, 2]) expect(inTurn(group, SUNDAY + w * WEEK, 'accra')[0]!.id).toBe('accra');
  });
});

it('connaît toutes les zones de la carte du globe', () => {
  for (const z of zones) if (z) expect([z, isValidTimeZone(z)]).toEqual([z, true]);
});
