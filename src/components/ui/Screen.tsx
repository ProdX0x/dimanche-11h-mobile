import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { Animated, Dimensions, Platform, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { SkyEmblems } from '@/components/SkyEmblems';
import { colors, emblems, gradients, layout, spacing } from '@/theme';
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
  /** Le contenu commence en haut, entre Raël et le symbole, et peut prendre toute la largeur (La vague). */
  immersive?: boolean;
}

export interface ScreenViewport {
  /** Largeur de l'écran et hauteur visible entre la barre d'état et la barre d'onglets. */
  width: number;
  height: number;
  /** Distance entre le haut de l'écran et le haut du contenu. */
  top: number;
}

const ViewportContext = createContext<ScreenViewport>({ width: 0, height: 0, top: 0 });

/** Zone visible de l'écran, pour un contenu qui doit tenir sur la première page. */
export const useScreenViewport = (): ScreenViewport => useContext(ViewportContext);

/**
 * Marge du haut que le contenu d'un Screen doit encore ajouter lui-même.
 * iOS la gère seul (contentInsetAdjustmentBehavior) ; Android non.
 */
export function useContentTopInset(): number {
  const insets = useSafeAreaInsets();
  return Platform.OS === 'ios' ? 0 : insets.top;
}

/**
 * Marge du bas que le contenu doit ajouter lui-même pour ne pas passer sous la barre d'onglets.
 * iOS : géré par le système (0).
 * Android : selon le téléphone et le mode de navigation (gestes ou 3 boutons), la barre Material
 * recouvre le bas de l'écran ou se place SOUS lui. On mesure donc où finit réellement l'écran
 * de l'onglet et on ne réserve que la partie vraiment recouverte. (Avant : 80 + marge système
 * toujours ajoutés ; sur Galaxy S10 en 3 boutons, l'accueil perdait ainsi ~130 points et la
 * carte « Avec Raël » paraissait coupée.)
 */
function useContentBottomInset(): { inset: number; onLayout?: (e: LayoutChangeEvent) => void } {
  const insets = useSafeAreaInsets();
  // Avant la mesure : l'hypothèse « recouvert » (comportement d'origine, vu sur l'émulateur).
  const [covered, setCovered] = useState<number | null>(null);
  const onLayout = useCallback(
    (e: LayoutChangeEvent) => {
      // Nouvelle architecture : la cible de l'événement est la vue native elle-même.
      (e.currentTarget as unknown as Measurable).measureInWindow((_x, y, _w, h) => {
        const screen = Dimensions.get('screen').height;
        // Haut de la barre d'onglets, en partant du bas de l'écran physique.
        const tabBarTop = screen - insets.bottom - layout.androidTabBarHeight;
        const next = Math.max(0, Math.round(y + h - tabBarTop));
        setCovered((prev) => (prev === next ? prev : next));
      });
    },
    [insets.bottom],
  );
  if (Platform.OS !== 'android') return { inset: 0 };
  return { inset: covered ?? layout.androidTabBarHeight + insets.bottom, onLayout };
}

/**
 * Voile dégradé sous la barre d'état (heure, batterie) : le texte qui défile s'y efface au lieu
 * de se superposer à l'heure du téléphone (vu sur iPhone et Android).
 */
function StatusScrim() {
  const insets = useSafeAreaInsets();
  if (!insets.top) return null;
  return (
    <LinearGradient
      pointerEvents="none"
      colors={gradients.statusScrim}
      locations={[0, 0.7, 1]}
      style={[styles.scrim, { height: insets.top + spacing.sm }]}
    />
  );
}

type Measurable = { measureInWindow: (cb: (x: number, y: number, w: number, h: number) => void) => void };

/** Fond étoilé + marges sûres : chaque onglet s'affiche dans un Screen. */
export function Screen({ children, fit = false, showEmblems = true, immersive = false }: ScreenProps) {
  if (fit) return <FitScreen>{children}</FitScreen>;
  return (
    <ScrollingScreen showEmblems={showEmblems} immersive={immersive}>
      {children}
    </ScrollingScreen>
  );
}

function ScrollingScreen({ children, showEmblems, immersive }: { children: ReactNode; showEmblems: boolean; immersive: boolean }) {
  const topInset = useContentTopInset();
  const bottom = useContentBottomInset();
  const bottomInset = bottom.inset;
  const insets = useSafeAreaInsets();
  const [scrollY] = useState(() => new Animated.Value(0));
  const [size, setSize] = useState({ width: 0, height: 0 });
  const inner = [styles.inner, immersive && styles.wide];

  const top = insets.top + spacing.sm;
  const covered = Platform.OS === 'ios' ? layout.iosTabBarHeight + insets.bottom : bottomInset;
  const viewport = useMemo(() => ({ width: size.width, height: Math.max(0, size.height - top - covered), top }), [size, top, covered]);
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSize((prev) => (prev.width === width && prev.height === height ? prev : { width, height }));
    bottom.onLayout?.(e);
  };

  return (
    <View style={styles.root} onLayout={onLayout} collapsable={false}>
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
        <View style={inner}>
          {showEmblems && !immersive ? <View style={styles.emblemSpace} /> : null}
          <ViewportContext.Provider value={viewport}>{children}</ViewportContext.Provider>
        </View>
      </Animated.ScrollView>
      <StatusScrim />
      {showEmblems ? (
        // Les emblèmes restent fixes dans le ciel ; le texte passe dessous en s'effaçant d'eux.
        <View pointerEvents="none" style={[styles.emblemLayer, { top: insets.top + spacing.sm }]}>
          <View style={inner}>
            <SkyEmblems height={emblems.tabHeight} scrollY={scrollY} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

function FitScreen({ children }: { children: ReactNode }) {
  const topInset = useContentTopInset();
  const bottom = useContentBottomInset();
  const bottomInset = bottom.inset;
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
    <View style={styles.root} onLayout={bottom.onLayout} collapsable={false}>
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
  wide: { maxWidth: layout.maxWideWidth },
  emblemSpace: { height: emblems.tabHeight + spacing.sm },
  scrim: { position: 'absolute', top: 0, left: 0, right: 0 },
  emblemLayer: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
});
