import { appConfig } from '@/config';
import type { Format } from '@/i18n/useFormat';
import type { Settings } from '@/state/settings';
import { cityName, getCity } from './cities';
import { JAPAN_TIME_ZONE, nextPlanetaryContact, upcomingSundayContacts, zonedParts } from './time';

/** Un moment à rappeler (contact local, avec Raël, d'une ville suivie…). */
export interface ContactEvent {
  key: string;
  start: number;
  title: string;
  body: string;
}

/** Une notification prête à programmer. */
export interface Reminder {
  id: string;
  at: number;
  title: string;
  body: string;
  /** Tombe la nuit chez la personne (22h–7h) : rappel qui doit passer le mode Sommeil. */
  night: boolean;
}

/** Heures de la nuit chez la personne : de 22h à 7h. */
const NIGHT_START = 22;
const NIGHT_END = 7;

/** iOS garde au plus 64 notifications programmées : on reste en dessous. */
export const MAX_REMINDERS = 60;
const WEEKS_AHEAD = 6;

/** Les prochains moments de contact choisis dans les réglages. */
export function contactEvents(settings: Settings, homeTimeZone: string, now: number, f: Format, weeks = WEEKS_AHEAD): ContactEvent[] {
  const { t } = f;
  const events: ContactEvent[] = [];
  if (settings.notifyLocal)
    for (const start of upcomingSundayContacts(homeTimeZone, now, weeks))
      events.push({ key: `local:${start}`, start, title: t('settings.myContact'), body: t('notifications.localBody') });
  if (settings.notifyJapan)
    for (const start of upcomingSundayContacts(JAPAN_TIME_ZONE, now, weeks))
      events.push({ key: `japan:${start}`, start, title: t('notifications.withRael'), body: t('notifications.japanBody') });
  if (appConfig.planetaryEnabled && settings.notifyPlanetary) {
    const start = nextPlanetaryContact(now);
    events.push({
      key: `planetary:${start}`,
      start,
      title: t('planetary.title'),
      body: t(appConfig.planetaryLiveUrl ? 'planetary.notificationBodyLive' : 'planetary.notificationBody'),
    });
  }
  if (settings.notifyCountries)
    for (const id of settings.followedCityIds) {
      const city = getCity(id);
      if (!city) continue;
      const name = cityName(city, f.lang);
      for (const start of upcomingSundayContacts(city.timeZone, now, weeks))
        events.push({ key: `city:${id}:${start}`, start, title: name, body: t('notifications.cityBody', { city: name }) });
    }
  return events.sort((a, b) => a.start - b.start);
}

/**
 * Regroupe les moments qui tombent au même instant (ma ville aussi suivie, villes voisines,
 * personne au Japon…) : une seule notification « Paris · Bruxelles : c'est le moment ».
 */
export function mergeEvents(events: readonly ContactEvent[]): ContactEvent[] {
  const byStart = new Map<number, ContactEvent[]>();
  for (const e of events) byStart.set(e.start, [...(byStart.get(e.start) ?? []), e]);
  return [...byStart.values()]
    .map(([first, ...rest]) => {
      if (!first || !rest.length) return first;
      const group = [first, ...rest];
      const titles = [...new Set(group.map((e) => e.title))];
      return { key: group.map((e) => e.key).join('+'), start: first.start, title: titles.join(' · '), body: first.body };
    })
    .filter((e): e is ContactEvent => e !== undefined)
    .sort((a, b) => a.start - b.start);
}

/** Ce que le téléphone doit programmer, et jusqu'à quand les rappels sont assurés. */
export interface ReminderPlan {
  reminders: Reminder[];
  /** Dernier rappel programmé (null s'il n'y en a aucun). */
  until: number | null;
  /** Rappels laissés de côté à cause du plafond : ils seront programmés aux prochaines ouvertures. */
  dropped: number;
}

/** Transforme les moments en notifications (rappel en avance + « c'est le moment »). */
export function planReminders(settings: Settings, homeTimeZone: string, now: number, f: Format): ReminderPlan {
  const lead = settings.advanceMinutes * 60_000;
  const isNight = (t: number) => {
    const { hour } = zonedParts(t, homeTimeZone);
    return hour >= NIGHT_START || hour < NIGHT_END;
  };
  const all: Reminder[] = [];
  for (const e of mergeEvents(contactEvents(settings, homeTimeZone, now, f))) {
    if (lead && e.start - lead > now)
      all.push({
        id: `${e.key}:before`,
        at: e.start - lead,
        title: f.t('notifications.soon', { title: e.title, delay: f.duration(settings.advanceMinutes) }),
        body: f.t('notifications.soonBody', { time: f.time(e.start, homeTimeZone) }),
        night: isNight(e.start - lead),
      });
    if (e.start > now)
      all.push({
        id: `${e.key}:now`,
        at: e.start,
        title: f.t('notifications.itsTime', { title: e.title }),
        body: e.body,
        night: isNight(e.start),
      });
  }
  all.sort((a, b) => a.at - b.at);
  const reminders = all.slice(0, MAX_REMINDERS);
  return { reminders, until: reminders.at(-1)?.at ?? null, dropped: all.length - reminders.length };
}

export function buildReminders(settings: Settings, homeTimeZone: string, now: number, f: Format): Reminder[] {
  return planReminders(settings, homeTimeZone, now, f).reminders;
}
