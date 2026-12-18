import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, spacing } from '@/theme';
import { AppText } from './AppText';

export interface SettingRowProps {
  title: string;
  hint?: string;
  /** Interrupteur, sélecteur… à droite. */
  control?: ReactNode;
  /** Contenu sous la ligne (ex. liste de villes). */
  children?: ReactNode;
  last?: boolean;
}

/** Ligne de réglage : titre, explication, commande à droite. */
export function SettingRow({ title, hint, control, children, last }: SettingRowProps) {
  return (
    <View style={[styles.row, !last && styles.divider]}>
      <View style={styles.head}>
        <View style={styles.texts}>
          <AppText variant="bodyStrong">{title}</AppText>
          {hint ? (
            <AppText variant="callout" color="muted">
              {hint}
            </AppText>
          ) : null}
        </View>
        {control}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { paddingVertical: spacing.md + spacing.xxs, gap: spacing.md },
  divider: { borderBottomWidth: StyleSheet.hairlineWidth * 2, borderBottomColor: colors.divider },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md + spacing.xxs },
  texts: { flex: 1, gap: spacing.xxs },
});
