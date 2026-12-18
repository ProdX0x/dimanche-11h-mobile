import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, layout, spacing } from '@/theme';
import { StarrySky } from './StarrySky';

export interface ScreenProps {
  children: ReactNode;
  /** Pas de marge du haut (l'en-tête gère lui-même la zone de l'encoche). */
  edgeToEdgeTop?: boolean;
}

/** Fond étoilé + défilement + marges sûres : chaque onglet s'affiche dans un Screen. */
export function Screen({ children, edgeToEdgeTop = false }: ScreenProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.root}>
      <StarrySky />
      <ScrollView
        contentInsetAdjustmentBehavior="never"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.content,
          { paddingTop: edgeToEdgeTop ? 0 : insets.top + spacing.xl, paddingBottom: spacing.xxl + spacing.lg },
        ]}
      >
        <View style={styles.inner}>{children}</View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, alignItems: 'center' },
  inner: { width: '100%', maxWidth: layout.maxContentWidth, paddingHorizontal: layout.screenPadding },
});
