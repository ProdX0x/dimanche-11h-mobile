import { describe, expect, it } from '@jest/globals';
import {
  CONTACT_DURATION_MS,
  JAPAN_TIME_ZONE,
  isLive,
  nextPlanetaryContact,
  nextSundayContact,
  relativeDay,
  upcomingSundayContacts,
  wallTimeToEpoch,
  zonedParts,
} from '../time';

const at = (iso: string) => Date.parse(iso);

describe('nextSundayContact', () => {
  it('donne dimanche 11h00 au Japon', () => {
    const t = nextSundayContact(JAPAN_TIME_ZONE, at('2026-12-18T13:00:00Z')); // vendredi
    expect(zonedParts(t, JAPAN_TIME_ZONE)).toMatchObject({ weekday: 0, hour: 11, minute: 0, day: 20, month: 12 });
  });

  it('11h au Japon = 03h00 à Paris, le dimanche même (hiver)', () => {
    const t = nextSundayContact(JAPAN_TIME_ZONE, at('2026-12-18T13:00:00Z'));
    expect(zonedParts(t, 'Europe/Paris')).toMatchObject({ weekday: 0, hour: 3, minute: 0 });
  });

  it('11h au Japon = 21h00 la veille à New York (hiver)', () => {
    const t = nextSundayContact(JAPAN_TIME_ZONE, at('2026-12-18T13:00:00Z'));
    expect(zonedParts(t, 'America/New_York')).toMatchObject({ weekday: 6, hour: 21 });
    expect(relativeDay(zonedParts(t, 'America/New_York').weekday)).toBe(-1);
  });

  it('11h au Japon = 12h30 à Adélaïde (heure d’été australe)', () => {
    const t = nextSundayContact(JAPAN_TIME_ZONE, at('2026-12-18T13:00:00Z'));
    expect(zonedParts(t, 'Australia/Adelaide')).toMatchObject({ hour: 12, minute: 30 });
  });

  it('reste « le prochain » pendant les 30 minutes du contact, puis passe à la semaine suivante', () => {
    const start = nextSundayContact('Europe/Paris', at('2026-12-18T13:00:00Z'));
    expect(nextSundayContact('Europe/Paris', start + 10 * 60_000)).toBe(start);
    expect(isLive(start, start + 10 * 60_000)).toBe(true);
    expect(nextSundayContact('Europe/Paris', start + CONTACT_DURATION_MS)).toBe(start + 7 * 86_400_000);
  });

  it('suit le changement d’heure (Paris, fin mars)', () => {
    const t = nextSundayContact('Europe/Paris', at('2027-03-26T12:00:00Z'));
    expect(zonedParts(t, 'Europe/Paris')).toMatchObject({ day: 28, hour: 11, minute: 0 });
  });
});

describe('upcomingSundayContacts', () => {
  it('donne des dimanches consécutifs', () => {
    const list = upcomingSundayContacts('Asia/Seoul', at('2026-12-18T13:00:00Z'), 3);
    expect(list).toHaveLength(3);
    expect(list.map((t) => zonedParts(t, 'Asia/Seoul').day)).toEqual([20, 27, 3]);
  });
});

describe('wallTimeToEpoch', () => {
  it('convertit une heure murale', () => {
    expect(wallTimeToEpoch(2026, 12, 20, 11, 0, JAPAN_TIME_ZONE)).toBe(at('2026-12-20T02:00:00Z'));
  });
});

describe('nextPlanetaryContact', () => {
  it('premier dimanche du mois à 21h au Japon', () => {
    const t = nextPlanetaryContact(at('2026-12-18T13:00:00Z'));
    expect(zonedParts(t, JAPAN_TIME_ZONE)).toMatchObject({ year: 2027, month: 1, day: 3, hour: 21, weekday: 0 });
  });
});

describe('changements d’heure récents (téléphones pas à jour)', () => {
  it('Cuba reste à l’heure d’été pendant l’hiver 2026-2027', () => {
    // Dimanche 20 décembre 2026, 15h00 UTC = 11h00 à La Havane (et non 10h00 comme sur un téléphone pas à jour).
    expect(zonedParts(Date.parse('2026-12-20T15:00:00Z'), 'America/Havana')).toMatchObject({ hour: 11, weekday: 0 });
    expect(nextSundayContact('America/Havana', Date.parse('2026-12-19T12:00:00Z'))).toBe(Date.parse('2026-12-20T15:00:00Z'));
  });
});
