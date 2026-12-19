import { beforeAll, describe, expect, it } from '@jest/globals';
import { createInstance } from 'i18next';

import fr from '@/i18n/locales/fr.json';
import { createFormat } from '@/i18n/useFormat';
import { DEFAULT_SETTINGS } from '@/state/settings';
import { MAX_REMINDERS, buildReminders, planReminders } from '../reminders';

const i18n = createInstance();

beforeAll(async () => {
  await i18n.init({ lng: 'fr', resources: { fr: { translation: fr } }, interpolation: { escapeValue: false } });
});

const now = Date.parse('2026-12-18T13:00:00Z');

describe('buildReminders', () => {
  it('programme un rappel en avance et un « c’est le moment » pour le contact local et avec Raël', () => {
    const f = createFormat('fr', i18n.t);
    const list = buildReminders(DEFAULT_SETTINGS, 'Europe/Paris', now, f);
    expect(list[0]).toMatchObject({ title: 'Avec Raël dans 10 min', body: 'À 03h00 chez toi.' });
    expect(list[1]).toMatchObject({ title: 'Avec Raël : c’est le moment', at: Date.parse('2026-12-20T02:00:00Z') });
    expect(list.every((r) => r.at > now)).toBe(true);
  });

  it('reste sous la limite d’iOS', () => {
    const f = createFormat('fr', i18n.t);
    const settings = { ...DEFAULT_SETTINGS, notifyCountries: true, followedCityIds: ['tokyo', 'paris', 'londres', 'sydney', 'newyork'] };
    expect(buildReminders(settings, 'Europe/Paris', now, f).length).toBeLessThanOrEqual(MAX_REMINDERS);
  });

  it('ne programme rien quand tout est coupé', () => {
    const f = createFormat('fr', i18n.t);
    const settings = { ...DEFAULT_SETTINGS, notifyLocal: false, notifyJapan: false };
    expect(buildReminders(settings, 'Europe/Paris', now, f)).toEqual([]);
  });

  it('regroupe les rappels du même instant (ma ville aussi suivie, villes voisines) : aucun doublon', () => {
    const f = createFormat('fr', i18n.t);
    const settings = { ...DEFAULT_SETTINGS, notifyJapan: false, notifyCountries: true, followedCityIds: ['paris', 'bruxelles'] };
    const list = buildReminders(settings, 'Europe/Paris', now, f);
    const ats = list.map((r) => r.at);
    expect(new Set(ats).size).toBe(ats.length);
    expect(list.find((r) => r.at === Date.parse('2026-12-20T10:00:00Z'))?.title).toBe(
      'Mon contact local · Paris · Bruxelles : c’est le moment',
    );
  });

  it('marque les rappels de nuit (Avec Raël à 03h00 à Paris) et pas ceux de jour', () => {
    const f = createFormat('fr', i18n.t);
    const list = buildReminders(DEFAULT_SETTINGS, 'Europe/Paris', now, f);
    expect(list.find((r) => r.at === Date.parse('2026-12-20T02:00:00Z'))?.night).toBe(true);
    expect(list.find((r) => r.at === Date.parse('2026-12-20T10:00:00Z'))?.night).toBe(false);
  });

  it('dit jusqu’à quand les rappels sont assurés et combien sont laissés de côté', () => {
    const f = createFormat('fr', i18n.t);
    const settings = {
      ...DEFAULT_SETTINGS,
      notifyCountries: true,
      followedCityIds: ['tokyo', 'londres', 'sydney', 'newyork', 'auckland', 'lima'],
    };
    const plan = planReminders(settings, 'Europe/Paris', now, f);
    expect(plan.reminders).toHaveLength(MAX_REMINDERS);
    expect(plan.dropped).toBeGreaterThan(0);
    expect(plan.until).toBe(plan.reminders.at(-1)?.at);
  });
});
