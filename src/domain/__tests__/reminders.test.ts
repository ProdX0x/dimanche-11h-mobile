import { beforeAll, describe, expect, it } from '@jest/globals';
import { createInstance } from 'i18next';

import fr from '@/i18n/locales/fr.json';
import { createFormat } from '@/i18n/useFormat';
import { DEFAULT_SETTINGS } from '@/state/settings';
import { MAX_REMINDERS, buildReminders } from '../reminders';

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
});
