import { LinearGradient } from 'expo-linear-gradient';
import { memo, useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, Animated, StyleSheet, View } from 'react-native';

import { colors, gradients } from '@/theme';

interface Star {
  left: number;
  top: number;
  size: number;
  opacity: number;
  twinkles: boolean;
}

function makeStars(count: number, seed: number): Star[] {
  // Générateur pseudo-aléatoire stable : le ciel ne change pas à chaque rendu.
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  return Array.from({ length: count }, (_, i) => {
    const r = rnd();
    return {
      left: rnd() * 100,
      top: rnd() * 100,
      size: r < 0.12 ? 3 : r < 0.5 ? 2 : 1,
      opacity: 0.25 + rnd() * 0.7,
      twinkles: i % 7 === 0,
    };
  });
}

/** Ciel bleu nuit étoilé, en fond de tous les écrans. */
export const StarrySky = memo(function StarrySky({ count = 110, seed = 7 }: { count?: number; seed?: number }) {
  const stars = useMemo(() => makeStars(count, seed), [count, seed]);
  const twinkle = useState(() => new Animated.Value(1))[0];

  useEffect(() => {
    let loop: Animated.CompositeAnimation | undefined;
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce) return;
      loop = Animated.loop(
        Animated.sequence([
          Animated.timing(twinkle, { toValue: 0.15, duration: 4000, useNativeDriver: true }),
          Animated.timing(twinkle, { toValue: 1, duration: 4000, useNativeDriver: true }),
        ]),
      );
      loop.start();
    });
    return () => loop?.stop();
  }, [twinkle]);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient colors={gradients.sky} locations={[0, 0.6, 1]} style={StyleSheet.absoluteFill} />
      {stars.map((s, i) => {
        const style = {
          left: `${s.left}%` as const,
          top: `${s.top}%` as const,
          width: s.size,
          height: s.size,
          borderRadius: s.size / 2,
        };
        return s.twinkles ? (
          <Animated.View key={i} style={[styles.star, style, { opacity: Animated.multiply(twinkle, s.opacity) }]} />
        ) : (
          <View key={i} style={[styles.star, style, { opacity: s.opacity }]} />
        );
      })}
    </View>
  );
});

const styles = StyleSheet.create({
  star: { position: 'absolute', backgroundColor: colors.white },
});
