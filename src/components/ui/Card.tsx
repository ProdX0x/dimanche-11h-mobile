import type { ReactNode } from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';

import { colors, radius, spacing } from '@/theme';

type CardVariant = 'default' | 'live' | 'rael';

export interface CardProps extends ViewProps {
  variant?: CardVariant;
  children: ReactNode;
}

/** Carte translucide à liseré doré : la forme de base de l'app. */
export function Card({ variant = 'default', style, children, ...rest }: CardProps) {
  return (
    <View {...rest} style={[styles.card, variant === 'live' && styles.live, variant === 'rael' && styles.rael, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderRadius: radius.card,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.lg + spacing.xs,
  },
  live: { borderColor: colors.live, borderWidth: 1.5 },
  rael: { borderColor: colors.goldLight },
});
