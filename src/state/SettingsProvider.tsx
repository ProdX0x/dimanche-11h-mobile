import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocales } from 'expo-localization';
import { type ReactNode, createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { getCity } from '@/domain/cities';
import i18n, { pickLanguage } from '@/i18n';
import { isLanguage } from '@/i18n/languages';
import { DEFAULT_SETTINGS, type Settings } from './settings';

const STORAGE_KEY = 'settings/v1';

interface SettingsContextValue {
  settings: Settings;
  /** false tant que les réglages enregistrés ne sont pas relus. */
  ready: boolean;
  update: (patch: Partial<Settings>) => void;
  toggleFollowedCity: (cityId: string) => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

/** Relit des réglages enregistrés en écartant toute valeur invalide. */
function sanitize(raw: unknown): Settings {
  const s = { ...DEFAULT_SETTINGS, ...(typeof raw === 'object' && raw ? raw : {}) } as Settings;
  return {
    ...s,
    language: isLanguage(s.language) ? s.language : null,
    homeCityId: getCity(s.homeCityId) ? s.homeCityId : null,
    followedCityIds: Array.isArray(s.followedCityIds) ? s.followedCityIds.filter((id) => getCity(id)) : [],
  };
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((json) => setSettings(sanitize(json ? JSON.parse(json) : null)))
      .catch(() => undefined)
      .finally(() => setReady(true));
  }, []);

  // Langue choisie dans l'app, sinon celle du téléphone. useLocales() se met à jour
  // quand l'utilisateur change la langue du système ou celle de l'app (Réglages iOS /
  // Android 13+) : l'interface suit en direct, sans redémarrage.
  const deviceLocales = useLocales();
  const deviceLanguage = pickLanguage(deviceLocales);
  useEffect(() => {
    void i18n.changeLanguage(settings.language ?? deviceLanguage);
  }, [settings.language, deviceLanguage]);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(settings)).catch(() => undefined);
  }, [settings, ready]);

  const update = useCallback((patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch })), []);

  const toggleFollowedCity = useCallback(
    (cityId: string) =>
      setSettings((s) => {
        const followed = s.followedCityIds.includes(cityId);
        return followed
          ? { ...s, followedCityIds: s.followedCityIds.filter((id) => id !== cityId) }
          : { ...s, followedCityIds: [...s.followedCityIds, cityId], notifyCountries: true };
      }),
    [],
  );

  const value = useMemo(() => ({ settings, ready, update, toggleFollowedCity }), [settings, ready, update, toggleFollowedCity]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings doit être utilisé dans <SettingsProvider>');
  return ctx;
}
