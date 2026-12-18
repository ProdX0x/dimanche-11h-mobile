import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, spacing } from '@/theme';

/** Élément encadré de deux filets dorés qui s'effacent vers l'extérieur. */
export function GoldRule({ children, width = 28 }: { children: ReactNode; width?: number }) {
  return (
    <View style={styles.row}>
      <LinearGradient
        colors={[colors.transparent, colors.gold]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[styles.line, { width }]}
      />
      {children}
      <LinearGradient
        colors={[colors.gold, colors.transparent]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[styles.line, { width }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.md + spacing.xxs },
  line: { height: 1 },
});
