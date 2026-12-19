import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';

import { appConfig } from '@/config';
import { useHome } from '@/hooks/useHome';
import i18n from '@/i18n';

/**
 * Statistiques anonymes, envoyées au même compteur que l'app web.
 * Aucun identifiant, aucun cookie, rien de personnel : un événement, la langue, la ville choisie, le système.
 */
type StatEvent = 'ouverture' | 'nouveau' | 'clic' | 'rappels_on' | 'rappels_off' | 'rappels_erreur' | 'ville' | 'langue';

let currentCity = '';
const device = Platform.OS === 'ios' ? 'ios' : Platform.OS === 'android' ? 'android' : 'ordi';

export function stat(event: StatEvent, detail = ''): void {
  if (__DEV__) return;
  fetch(appConfig.statsUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    // a: 1 = app installée (l'app mobile l'est toujours).
    body: JSON.stringify({ e: event, x: detail, l: i18n.language, v: currentCity, a: 1, m: device }),
  }).catch(() => undefined);
}

const FIRST_LAUNCH_KEY = 'stats/first-launch-done';
const RETURN_AFTER_MS = 20 * 60_000;

/** Compte les ouvertures de l'app (et le retour après 20 min d'absence). */
export function useAppStats(ready: boolean): void {
  const home = useHome();
  const hiddenAt = useRef<number | null>(null);
  const cityId = home.city?.id ?? '';
  useEffect(() => {
    currentCity = cityId;
  }, [cityId]);

  useEffect(() => {
    if (!ready) return;
    stat('ouverture');
    AsyncStorage.getItem(FIRST_LAUNCH_KEY)
      .then((done) => {
        if (!done) {
          stat('nouveau');
          return AsyncStorage.setItem(FIRST_LAUNCH_KEY, '1');
        }
      })
      .catch(() => undefined);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background') hiddenAt.current = Date.now();
      if (state === 'active' && hiddenAt.current && Date.now() - hiddenAt.current > RETURN_AFTER_MS) stat('ouverture', 'retour');
    });
    return () => sub.remove();
  }, [ready]);
}
