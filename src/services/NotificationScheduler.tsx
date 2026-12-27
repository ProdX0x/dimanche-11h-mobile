import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

import { buildReminders } from '@/domain/reminders';
import { stat } from './stats';
import { useHome } from '@/hooks/useHome';
import { useFormat } from '@/i18n/useFormat';
import { useSettings } from '@/state/SettingsProvider';
import { getPermission, onQuietEnd, scheduleReminders } from './notifications';

/**
 * Tient les notifications à jour : à chaque changement de réglage, de langue ou de ville,
 * et à chaque retour dans l'app (les rappels couvrent les 6 prochaines semaines).
 */
export function NotificationScheduler() {
  const { settings, ready } = useSettings();
  const { timeZone } = useHome();
  const format = useFormat();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    if (!ready) return;
    const run = () => {
      clearTimeout(timer.current);
      timer.current = setTimeout(async () => {
        try {
          if ((await getPermission()) !== 'granted') return;
          await scheduleReminders(buildReminders(settings, timeZone, Date.now(), format));
        } catch {
          // Un échec ne doit jamais gêner l'app : on le compte (anonymement) et on réessaiera au prochain retour.
          stat('rappels_erreur');
        }
      }, 600);
    };
    run();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && run());
    const offQuiet = onQuietEnd(run);
    return () => {
      clearTimeout(timer.current);
      sub.remove();
      offQuiet();
    };
  }, [ready, settings, timeZone, format]);

  return null;
}
