import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors } from '@/theme';

/** Liquid Glass d'iOS 26 disponible sur cet appareil (calculé une fois). */
const LIQUID_GLASS = Platform.OS === 'ios' && isLiquidGlassAvailable();

export interface GlassSurfaceProps {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Teinte posée sur le verre. */
  tint?: string;
  /** Réagit au toucher (reflet, léger rebond) : pour les boutons. */
  interactive?: boolean;
  testID?: string;
}

/**
 * Surface de verre native, la matière de base de l'app :
 * - iOS 26 et plus : Liquid Glass d'Apple (UIGlassEffect) ;
 * - iOS plus ancien : flou système (UIVisualEffectView) ;
 * - Android : surface translucente Material (le flou temps réel y est coûteux et instable).
 */
export function GlassSurface({ children, style, tint = colors.glassTint, interactive = false, testID }: GlassSurfaceProps) {
  if (LIQUID_GLASS) {
    return (
      <GlassView
        testID={testID}
        glassEffectStyle="regular"
        colorScheme="dark"
        tintColor={tint}
        isInteractive={interactive}
        style={[styles.clip, style]}
      >
        {children}
      </GlassView>
    );
  }
  if (Platform.OS === 'ios') {
    return (
      <View testID={testID} style={[styles.clip, style]}>
        <BlurView tint="systemUltraThinMaterialDark" intensity={60} style={StyleSheet.absoluteFill} />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: tint }]} />
        {children}
      </View>
    );
  }
  return (
    <View testID={testID} style={[styles.clip, styles.fallback, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  fallback: { backgroundColor: colors.glassFallback },
});
