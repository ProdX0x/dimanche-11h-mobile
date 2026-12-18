import type { ReactNode } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, layout, spacing } from '@/theme';
import { StarrySky } from './StarrySky';

export interface ScreenProps {
  children: ReactNode;
  /** Pas de marge du haut (l'en-tête gère lui-même la zone de l'encoche). */
  edgeToEdgeTop?: boolean;
}

/**
 * Marge du haut que le contenu d'un Screen doit encore ajouter lui-même.
 * iOS la gère seul (contentInsetAdjustmentBehavior) ; Android non.
 */
export function useContentTopInset(): number {
  const insets = useSafeAreaInsets();
  return Platform.OS === 'ios' ? 0 : insets.top;
}

/** Fond étoilé + défilement + marges sûres : chaque onglet s'affiche dans un Screen. */
export function Screen({ children, edgeToEdgeTop = false }: ScreenProps) {
  const topInset = useContentTopInset();
  return (
    <View style={styles.root}>
      <StarrySky />
      <ScrollView
        // iOS : le système réserve lui-même la place de la barre d'onglets Liquid Glass
        // (le contenu défile dessous, comme dans les apps Apple). Android : la barre native
        // Material 3 ne recouvre pas le contenu.
        contentInsetAdjustmentBehavior="automatic"
        automaticallyAdjustsScrollIndicatorInsets
        // Comportement d'app native : un écran qui tient en entier ne bouge pas.
        // Le défilement (et le rebond iOS) n'existe que s'il y a du contenu à voir en plus.
        alwaysBounceVertical={false}
        overScrollMode="never"
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.content,
          { paddingTop: edgeToEdgeTop ? topInset : topInset + spacing.xl, paddingBottom: spacing.xxl },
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
