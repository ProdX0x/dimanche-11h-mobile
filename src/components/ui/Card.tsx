import type { ReactNode } from 'react';
import { StyleSheet, type ViewProps } from 'react-native';

import { colors, radius, spacing } from '@/theme';
import { GlassSurface } from './GlassSurface';

type CardVariant = 'default' | 'live' | 'rael';

export interface CardProps extends Pick<ViewProps, 'style' | 'testID'> {
  variant?: CardVariant;
  children: ReactNode;
}

/** Carte en verre natif (Liquid Glass sur iOS 26) à liseré doré : la forme de base de l'app. */
export function Card({ variant = 'default', style, testID, children }: CardProps) {
  return (
    <GlassSurface
      testID={testID}
      tint={variant === 'live' ? colors.glassTintLive : colors.glassTint}
      style={[styles.card, variant === 'live' && styles.live, variant === 'rael' && styles.rael, style]}
    >
      {children}
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  card: {
    borderColor: colors.cardBorder,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderRadius: radius.card,
    borderCurve: 'continuous',
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.lg + spacing.xs,
  },
  live: { borderColor: colors.live, borderWidth: 1.5 },
  rael: { borderColor: colors.goldLight },
});
