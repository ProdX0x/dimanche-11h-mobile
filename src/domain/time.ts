/**
 * Calculs d'heure. Les fuseaux horaires servent uniquement ici, en interne :
 * l'app n'affiche jamais de fuseau ni d'UTC, seulement des heures locales.
 */

export const JAPAN_TIME_ZONE = 'Asia/Tokyo';
/** Durée pendant laquelle un contact est « en cours ». */
export const CONTACT_DURATION_MS = 30 * 60_000;
export const CONTACT_HOUR = 11;
export const PLANETARY_HOUR = 21;

const MINUTE = 60_000;
const DAY = 86_400_000;
const WEEKDAYS: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

export interface ZonedParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  /** 0 = dimanche. */
  weekday: number;
}

const formatters = new Map<string, Intl.DateTimeFormat>();
function formatter(timeZone: string): Intl.DateTimeFormat {
  let f = formatters.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
      weekday: 'short',
    });
    formatters.set(timeZone, f);
  }
  return f;
}

export function isValidTimeZone(timeZone: string): boolean {
  try {
    formatter(timeZone);
    return true;
  } catch {
    return false;
  }
}

/**
 * Changements d'heure décidés récemment, que les téléphones pas encore mis à jour ignorent.
 * Pendant chaque période, on impose le décalage officiel par un simple calcul (sans dépendre des données du téléphone).
 * Trouvés par le contrôle des heures sur l'appareil (écran caché « verification »).
 */
const FAR_FUTURE = Date.UTC(2100, 0, 1);

const RULE_PATCHES: Readonly<Record<string, readonly { from: number; to: number; offsetMinutes: number }[]>> = {
  // Cuba garde l'heure d'été tout l'hiver 2026-2027 (décision du 24 octobre 2026) : 4 h de moins que la référence interne.
  'America/Havana': [{ from: Date.UTC(2026, 10, 1, 5), to: Date.UTC(2027, 2, 14, 5), offsetMinutes: -240 }],
  // Changements d'heure définitifs de 2024-2026, absents des téléphones dont les données horaires
  // n'ont pas été mises à jour (vu sur l'émulateur Android 15) : heure fixe, pour tous les appareils.
  // Colombie-Britannique, Alberta, Manitoba : heure d'été permanente depuis mars 2026.
  'America/Vancouver': [{ from: Date.UTC(2026, 2, 8, 10), to: FAR_FUTURE, offsetMinutes: -420 }],
  'America/Edmonton': [{ from: Date.UTC(2026, 2, 8, 9), to: FAR_FUTURE, offsetMinutes: -360 }],
  'America/Winnipeg': [{ from: Date.UTC(2026, 2, 8, 8), to: FAR_FUTURE, offsetMinutes: -300 }],
  // Paraguay : heure fixe depuis octobre 2024.
  'America/Asuncion': [{ from: Date.UTC(2024, 9, 6, 4), to: FAR_FUTURE, offsetMinutes: -180 }],
  // Maroc : heure fixe à partir du 20 septembre 2026.
  'Africa/Casablanca': [{ from: Date.UTC(2026, 8, 20, 1), to: FAR_FUTURE, offsetMinutes: 0 }],
};

/**
 * Fuseau et instant à donner au moteur de dates du téléphone pour afficher l'heure murale juste.
 * Hors correctif : inchangés. Pendant un correctif : l'instant décalé, lu comme une heure de référence interne.
 */
export function resolveZone(timeZone: string, epochMs: number): { timeZone: string; epochMs: number } {
  const patch = RULE_PATCHES[timeZone]?.find((r) => epochMs >= r.from && epochMs < r.to);
  return patch ? { timeZone: 'UTC', epochMs: epochMs + patch.offsetMinutes * 60_000 } : { timeZone, epochMs };
}

/** Date et heure murale d'un instant dans un fuseau. */
export function zonedParts(epochMs: number, timeZone: string): ZonedParts {
  const p: Record<string, string> = {};
  const z = resolveZone(timeZone, epochMs);
  for (const part of formatter(z.timeZone).formatToParts(new Date(z.epochMs))) p[part.type] = part.value;
  return {
    year: Number(p.year),
    month: Number(p.month),
    day: Number(p.day),
    hour: Number(p.hour) % 24,
    minute: Number(p.minute),
    second: Number(p.second),
    weekday: WEEKDAYS[p.weekday ?? 'Sun'] ?? 0,
  };
}

function offsetMs(epochMs: number, timeZone: string): number {
  const p = zonedParts(epochMs, timeZone);
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(epochMs / 1000) * 1000;
}

/** Instant correspondant à une heure murale dans un fuseau (gère les changements d'heure). */
export function wallTimeToEpoch(year: number, month: number, day: number, hour: number, minute: number, timeZone: string): number {
  const guess = Date.UTC(year, month - 1, day, hour, minute);
  let result = guess - offsetMs(guess, timeZone);
  const second = offsetMs(result, timeZone);
  if (guess - second !== result) result = guess - second;
  return result;
}

function wallTimeInDays(from: ZonedParts, days: number, hour: number, timeZone: string): number {
  const d = new Date(Date.UTC(from.year, from.month - 1, from.day + days));
  return wallTimeToEpoch(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), hour, 0, timeZone);
}

/**
 * Prochain dimanche 11h00 dans ce fuseau.
 * Un contact déjà commencé reste « le prochain » pendant sa durée.
 */
export function nextSundayContact(timeZone: string, now: number): number {
  const p = zonedParts(now, timeZone);
  const daysToSunday = (7 - p.weekday) % 7;
  let t = wallTimeInDays(p, daysToSunday, CONTACT_HOUR, timeZone);
  if (t + CONTACT_DURATION_MS <= now) t = wallTimeInDays(p, daysToSunday + 7, CONTACT_HOUR, timeZone);
  return t;
}

/** Les `count` prochains dimanches 11h00 dans ce fuseau, à partir de maintenant. */
export function upcomingSundayContacts(timeZone: string, now: number, count: number): number[] {
  const result: number[] = [];
  let from = now;
  for (let i = 0; i < count; i++) {
    const t = nextSundayContact(timeZone, from);
    result.push(t);
    from = t + CONTACT_DURATION_MS;
  }
  return result;
}

/** Prochain contact planétaire : premier dimanche du mois, 21h00 au Japon. */
export function nextPlanetaryContact(now: number): number {
  const p = zonedParts(now, JAPAN_TIME_ZONE);
  let { year, month } = p;
  for (let i = 0; i < 3; i++) {
    for (let day = 1; day <= 7; day++) {
      const t = wallTimeToEpoch(year, month, day, PLANETARY_HOUR, 0, JAPAN_TIME_ZONE);
      if (zonedParts(t, JAPAN_TIME_ZONE).weekday === 0) {
        if (t + CONTACT_DURATION_MS > now) return t;
        break;
      }
    }
    month++;
    if (month > 12) {
      month = 1;
      year++;
    }
  }
  return now + 31 * DAY;
}

export const isLive = (start: number, now: number): boolean => now >= start && now < start + CONTACT_DURATION_MS;

export const minutesLeft = (start: number, now: number): number => Math.max(1, Math.ceil((start + CONTACT_DURATION_MS - now) / MINUTE));

/** -1 = la veille, 1 = le lendemain, 0 = le dimanche même. */
export function relativeDay(weekday: number): -1 | 0 | 1 {
  if (weekday === 6) return -1;
  if (weekday === 1) return 1;
  return 0;
}

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

export function countdownParts(ms: number): CountdownParts | null {
  if (ms <= 0) return null;
  const s = Math.floor(ms / 1000);
  return {
    days: Math.floor(s / 86_400),
    hours: Math.floor((s % 86_400) / 3600),
    minutes: Math.floor((s % 3600) / 60),
    seconds: s % 60,
  };
}

/** Fuseau de l'appareil, ou null s'il est inconnu. */
export function deviceTimeZone(): string | null {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return tz && isValidTimeZone(tz) ? tz : null;
  } catch {
    return null;
  }
}
