import { appConfig } from '@/config';
import type { Format } from '@/i18n/useFormat';
import type { Settings } from '@/state/settings';
import { cityName, getCity } from './cities';
import { JAPAN_TIME_ZONE, nextPlanetaryContact, upcomingSundayContacts } from './time';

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
}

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

/** Transforme les moments en notifications (rappel en avance + « c'est le moment »). */
export function buildReminders(settings: Settings, homeTimeZone: string, now: number, f: Format): Reminder[] {
  const lead = settings.advanceMinutes * 60_000;
  const reminders: Reminder[] = [];
  for (const e of contactEvents(settings, homeTimeZone, now, f)) {
    if (lead && e.start - lead > now)
      reminders.push({
        id: `${e.key}:before`,
        at: e.start - lead,
        title: f.t('notifications.soon', { title: e.title, delay: f.duration(settings.advanceMinutes) }),
        body: f.t('notifications.soonBody', { time: f.time(e.start, homeTimeZone) }),
      });
    if (e.start > now)
      reminders.push({ id: `${e.key}:now`, at: e.start, title: f.t('notifications.itsTime', { title: e.title }), body: e.body });
  }
  return reminders.sort((a, b) => a.at - b.at).slice(0, MAX_REMINDERS);
}
