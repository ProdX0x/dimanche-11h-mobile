import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { getPermission, type PermissionState, requestPermission } from '@/services/notifications';

/** État de l'autorisation des notifications, relu au retour dans l'app. */
export function useNotificationPermission() {
  const [state, setState] = useState<PermissionState | null>(null);
  const refresh = useCallback(
    () =>
      void getPermission()
        .then(setState)
        .catch(() => setState('undetermined')),
    [],
  );
  useEffect(() => {
    refresh();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && refresh());
    return () => sub.remove();
  }, [refresh]);
  const request = useCallback(async () => {
    const next = await requestPermission();
    setState(next);
    return next;
  }, []);
  return { state, request };
}
