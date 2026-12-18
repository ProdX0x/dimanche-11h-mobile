import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';
import { AppText } from './AppText';

/** Titre d'écran et phrase d'introduction centrés. */
export function SectionHeader({ title, lead }: { title: string; lead?: string }) {
  return (
    <View style={styles.container}>
      <AppText variant="title" align="center" accessibilityRole="header">
        {title}
      </AppText>
      {lead ? (
        <AppText variant="body" color="muted" align="center" style={styles.lead}>
          {lead}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: spacing.xl, gap: spacing.xs + spacing.xxs },
  lead: { maxWidth: 520, alignSelf: 'center' },
});
