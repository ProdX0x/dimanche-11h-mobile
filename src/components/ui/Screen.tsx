import type { ReactNode } from 'react';
import { useState } from 'react';
import { Animated, Platform, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { SkyEmblems } from '@/components/SkyEmblems';
import { colors, emblems, layout, spacing } from '@/theme';
import { StarrySky } from './StarrySky';

export interface ScreenProps {
  children: ReactNode;
  /**
   * Écran « ajusté » (l'accueil) : la page est calculée pour tenir entièrement dans la zone
   * visible, entre l'encoche et la barre d'onglets ; elle ne défile qu'en secours (petit
   * iPhone, texte agrandi, langue plus longue).
   */
  fit?: boolean;
  /** Raël et le symbole en haut de l'écran (estompés au défilement). Par défaut : oui. */
  showEmblems?: boolean;
}

/**
 * Marge du haut que le contenu d'un Screen doit encore ajouter lui-même.
 * iOS la gère seul (contentInsetAdjustmentBehavior) ; Android non.
 */
export function useContentTopInset(): number {
  const insets = useSafeAreaInsets();
  return Platform.OS === 'ios' ? 0 : insets.top;
}

/**
 * Marge du bas que le contenu doit ajouter lui-même : sur Android, la barre d'onglets Material
 * recouvre le bas de l'écran (vu sur les captures de l'émulateur). iOS : géré par le système.
 */
function useContentBottomInset(): number {
  const insets = useSafeAreaInsets();
  return Platform.OS === 'ios' ? 0 : layout.androidTabBarHeight + insets.bottom;
}

/** Fond étoilé + marges sûres : chaque onglet s'affiche dans un Screen. */
export function Screen({ children, fit = false, showEmblems = true }: ScreenProps) {
  if (fit) return <FitScreen>{children}</FitScreen>;
  return <ScrollingScreen showEmblems={showEmblems}>{children}</ScrollingScreen>;
}

function ScrollingScreen({ children, showEmblems }: { children: ReactNode; showEmblems: boolean }) {
  const topInset = useContentTopInset();
  const bottomInset = useContentBottomInset();
  const insets = useSafeAreaInsets();
  const [scrollY] = useState(() => new Animated.Value(0));

  return (
    <View style={styles.root}>
      <StarrySky />
      <Animated.ScrollView
        // iOS : le système réserve TOUJOURS la place de l'encoche et de la barre d'onglets
        // Liquid Glass (« automatic » ne le fait que si l'écran défile). Android : la barre
        // Material 3 ne recouvre pas le contenu.
        contentInsetAdjustmentBehavior="always"
        automaticallyAdjustsScrollIndicatorInsets
        // Un écran qui tient en entier ne bouge pas ; le rebond n'existe que s'il y a plus à voir.
        alwaysBounceVertical={false}
        overScrollMode="never"
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })}
        contentContainerStyle={[styles.content, { paddingTop: topInset + spacing.sm, paddingBottom: bottomInset + spacing.xxl }]}
      >
        <View style={styles.inner}>
          {showEmblems ? <View style={styles.emblemSpace} /> : null}
          {children}
        </View>
      </Animated.ScrollView>
      {showEmblems ? (
        // Les emblèmes restent fixes dans le ciel ; le texte passe dessous en s'effaçant d'eux.
        <View pointerEvents="none" style={[styles.emblemLayer, { top: insets.top + spacing.sm }]}>
          <View style={styles.inner}>
            <SkyEmblems height={emblems.tabHeight} scrollY={scrollY} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

function FitScreen({ children }: { children: ReactNode }) {
  const topInset = useContentTopInset();
  const bottomInset = useContentBottomInset();
  const page = (
    <Animated.ScrollView
      contentInsetAdjustmentBehavior="never"
      alwaysBounceVertical={false}
      overScrollMode="never"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.fitContent}
    >
      <View style={[styles.inner, styles.fill]}>{children}</View>
    </Animated.ScrollView>
  );
  return (
    <View style={styles.root}>
      <StarrySky />
      {Platform.OS === 'ios' ? (
        // SafeAreaView natif : sa zone sûre inclut la barre d'onglets (UITabBarController),
        // le contenu se cale donc exactement entre l'encoche et la barre.
        <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={styles.fill}>
          {page}
        </SafeAreaView>
      ) : (
        // Android : entre la barre d'état et la barre d'onglets Material, qui recouvre le bas.
        <View style={[styles.fill, { paddingTop: topInset, paddingBottom: bottomInset }]}>{page}</View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  fill: { flex: 1 },
  content: { flexGrow: 1, alignItems: 'center' },
  fitContent: { flexGrow: 1, alignItems: 'center' },
  inner: { width: '100%', maxWidth: layout.maxContentWidth, paddingHorizontal: layout.screenPadding },
  emblemSpace: { height: emblems.tabHeight + spacing.sm },
  emblemLayer: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
});
