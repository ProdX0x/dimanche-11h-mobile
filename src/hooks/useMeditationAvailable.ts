import { appConfig } from '@/config';
import { CONTACT_HOUR, zonedParts } from '@/domain/time';
import { useSettings } from '@/state/SettingsProvider';
import { useHome } from './useHome';

const OPENS_MINUTES_BEFORE = 5;

/** Le bouton de méditation apparaît le dimanche, de 10h55 à la fin du contact (heure locale). */
export function useMeditationAvailable(now: number): boolean {
  const { timeZone } = useHome();
  const { settings } = useSettings();
  if (appConfig.meditationTestMode) return true;
  const p = zonedParts(now, timeZone);
  if (p.weekday !== 0) return false;
  const minutes = p.hour * 60 + p.minute;
  const start = CONTACT_HOUR * 60;
  return minutes >= start - OPENS_MINUTES_BEFORE && minutes < start + 1 + settings.meditationMinutes;
}
