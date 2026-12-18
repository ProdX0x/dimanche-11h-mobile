import { getCalendars } from 'expo-localization';
import { useMemo } from 'react';

import { type City, cityForTimeZone, cityName, getCity } from '@/domain/cities';
import { deviceTimeZone, isValidTimeZone } from '@/domain/time';
import { useFormat } from '@/i18n/useFormat';
import { useSettings } from '@/state/SettingsProvider';

const FALLBACK_TIME_ZONE = 'Europe/Paris';

function phoneTimeZone(): string | null {
  const tz = getCalendars()[0]?.timeZone;
  return tz && isValidTimeZone(tz) ? tz : deviceTimeZone();
}

export interface Home {
  /** Fuseau interne de l'utilisateur (jamais affiché). */
  timeZone: string;
  /** Ville choisie ou détectée, si connue. */
  city: City | undefined;
  /** Ville détectée automatiquement. */
  autoCity: City | undefined;
  /** Nom de la ville dans la langue choisie, ou vide. */
  name: string;
}

/** Où se trouve l'utilisateur : sa ville choisie, sinon celle du téléphone. */
export function useHome(): Home {
  const { settings } = useSettings();
  const { lang } = useFormat();
  return useMemo(() => {
    const tz = phoneTimeZone();
    const autoCity = cityForTimeZone(tz);
    const chosen = getCity(settings.homeCityId);
    const city = chosen ?? autoCity;
    return {
      timeZone: chosen?.timeZone ?? tz ?? FALLBACK_TIME_ZONE,
      city,
      autoCity,
      name: city ? cityName(city, lang) : '',
    };
  }, [settings.homeCityId, lang]);
}
