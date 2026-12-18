import type { ViewStyle } from 'react-native';
import { colors } from './colors';

/** Halos et ombres réutilisables. */
export const glow = {
  gold: {
    shadowColor: colors.goldLight,
    shadowOpacity: 0.45,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
  },
  goldSoft: {
    shadowColor: colors.goldLight,
    shadowOpacity: 0.2,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 0 },
  },
} as const satisfies Record<string, ViewStyle>;

/** Durées d'animation (ms). */
export const motion = {
  fast: 200,
  normal: 350,
  slow: 800,
  fade: 1200,
  breath: 10000,
} as const;
