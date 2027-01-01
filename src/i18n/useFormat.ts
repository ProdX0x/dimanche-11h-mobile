import { useMemo } from 'react';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';

import { type Language, LOCALES, isLanguage, DEFAULT_LANGUAGE } from './languages';
import { countdownParts, relativeDay, resolveZone, zonedParts } from '@/domain/time';

const pad = (n: number): string => String(n).padStart(2, '0');

type DateKind = 'long' | 'weekday' | 'shortWeekday' | 'short';

const dateFormatters = new Map<string, Intl.DateTimeFormat>();
function dateFormatter(locale: string, kind: DateKind, timeZone: string): Intl.DateTimeFormat {
  const key = `${locale}|${kind}|${timeZone}`;
  let f = dateFormatters.get(key);
  if (!f) {
    const options: Intl.DateTimeFormatOptions =
      kind === 'long'
        ? { weekday: 'long', day: 'numeric', month: 'long' }
        : kind === 'weekday'
          ? { weekday: 'long' }
          : kind === 'shortWeekday'
            ? { weekday: 'short' }
            : { weekday: 'short', day: 'numeric' };
    f = new Intl.DateTimeFormat(locale, { ...options, timeZone });
    dateFormatters.set(key, f);
  }
  return f;
}

/** Formate une date en tenant compte des changements d'heure récents (voir resolveZone). */
function formatIn(locale: string, kind: DateKind, timeZone: string, epochMs: number): string {
  const z = resolveZone(timeZone, epochMs);
  return dateFormatter(locale, kind, z.timeZone).format(z.epochMs);
}

/** Mise en forme des heures, dates et comptes à rebours dans une langue (utilisable hors composants). */
export function createFormat(lang: Language, t: TFunction) {
  const locale = LOCALES[lang];
  const clock = (hour: number, minute: number) => `${pad(hour)}${t('time.separator')}${pad(minute)}`;
  return {
    lang,
    locale,
    t,
    clock,
    /** « 03h00 » : heure murale d'un instant dans un fuseau. */
    time: (epochMs: number, timeZone: string) => {
      const p = zonedParts(epochMs, timeZone);
      return clock(p.hour, p.minute);
    },
    /** « dimanche 21 décembre ». */
    longDate: (epochMs: number, timeZone: string) => formatIn(locale, 'long', timeZone, epochMs),
    /** « dimanche ». */
    weekday: (epochMs: number, timeZone: string) => formatIn(locale, 'weekday', timeZone, epochMs),
    /** « dim. 03h00 » : jour court et heure, pour les lignes serrées. */
    dayTime: (epochMs: number, timeZone: string) => {
      const p = zonedParts(epochMs, timeZone);
      return `${formatIn(locale, 'shortWeekday', timeZone, epochMs)} ${clock(p.hour, p.minute)}`;
    },
    /** « dim. 21 ». */
    shortDate: (epochMs: number, timeZone: string) => formatIn(locale, 'short', timeZone, epochMs),
    /** « la veille » / « le lendemain » / vide. */
    relative: (epochMs: number, timeZone: string) => {
      const r = relativeDay(zonedParts(epochMs, timeZone).weekday);
      return r === -1 ? t('time.dayBefore') : r === 1 ? t('time.dayAfter') : '';
    },
    /** « dans 2 j 3 h 04 min ». */
    countdown: (ms: number) => {
      const c = countdownParts(ms);
      if (!c) return '';
      if (c.days) return t('time.countdown.days', { days: c.days, hours: c.hours, minutes: pad(c.minutes) });
      if (c.hours) return t('time.countdown.hours', { hours: c.hours, minutes: pad(c.minutes), seconds: pad(c.seconds) });
      return t('time.countdown.minutes', { minutes: c.minutes, seconds: pad(c.seconds) });
    },
    /** « 10 min » / « 1 h ». */
    duration: (minutes: number) => (minutes >= 60 ? t('time.oneHour') : t('time.minutes', { count: minutes })),
  };
}

export type Format = ReturnType<typeof createFormat>;

/** Mise en forme dans la langue choisie, pour les composants. */
export function useFormat(): Format {
  const { t, i18n } = useTranslation();
  const lang: Language = isLanguage(i18n.language) ? i18n.language : DEFAULT_LANGUAGE;
  return useMemo(() => createFormat(lang, t), [lang, t]);
}
