import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { appNow } from '@/domain/clock';

/** L'heure actuelle, rafraîchie à intervalle régulier et au retour dans l'app. */
export function useNow(intervalMs = 1000): number {
  const [now, setNow] = useState(() => appNow());
  useEffect(() => {
    const id = setInterval(() => setNow(appNow()), intervalMs);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') setNow(appNow());
    });
    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, [intervalMs]);
  return now;
}
