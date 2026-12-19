import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import {
  getExactAlarms,
  getScheduledSummary,
  onScheduledChange,
  requestExactAlarms,
  type ScheduledSummary,
} from '@/services/notifications';

/** État réel des rappels, lu dans le téléphone : nombre programmé, dernier rappel, alarmes exactes (Android). */
export function useReminderStatus(enabled: boolean) {
  const [summary, setSummary] = useState<ScheduledSummary | null>(null);
  const [exactAlarms, setExactAlarms] = useState(true);

  const refresh = useCallback(() => {
    if (!enabled) return;
    getScheduledSummary()
      .then(setSummary)
      .catch(() => setSummary(null));
    getExactAlarms()
      .then(setExactAlarms)
      .catch(() => setExactAlarms(true));
  }, [enabled]);

  useEffect(() => {
    refresh();
    const off = onScheduledChange(setSummary);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && refresh());
    return () => {
      off();
      sub.remove();
    };
  }, [refresh]);

  const allowExactAlarms = useCallback(async () => {
    setExactAlarms(await requestExactAlarms().catch(() => false));
  }, []);

  return { summary, exactAlarms, allowExactAlarms };
}
