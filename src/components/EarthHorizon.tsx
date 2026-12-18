import { memo, useMemo } from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';

import { colors } from '@/theme';

/** Courbe de la Terre et ses lumières, sous l'accueil. */
export const EarthHorizon = memo(function EarthHorizon() {
  const lights = useMemo(() => {
    let s = 42;
    const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    return Array.from({ length: 70 }, () => {
      const x = 110 + rnd() * 250;
      const base = 90 - 82 * (1 - ((x - 200) / 220) ** 2);
      return { x, y: base + 4 + rnd() * (90 - base - 4), r: 0.4 + rnd() * 0.9, o: 0.4 + rnd() * 0.6 };
    });
  }, []);

  return (
    <Svg viewBox="0 0 400 90" preserveAspectRatio="none" style={styles.svg} accessible={false}>
      <Defs>
        <RadialGradient id="earth" cx="50%" cy="0%" r="90%">
          <Stop offset="0" stopColor={colors.earthGlow} />
          <Stop offset="0.55" stopColor={colors.backgroundRaised} />
          <Stop offset="1" stopColor={colors.background} stopOpacity={0} />
        </RadialGradient>
        <LinearGradient id="rim" x1="0" x2="1">
          <Stop offset="0" stopColor={colors.earthRimEdge} stopOpacity={0} />
          <Stop offset="0.5" stopColor={colors.earthRim} />
          <Stop offset="1" stopColor={colors.earthRimEdge} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Path d="M-20 90 Q200 8 420 90Z" fill="url(#earth)" />
      <Path d="M-20 90 Q200 8 420 90" fill="none" stroke="url(#rim)" strokeWidth={1.4} />
      <G fill={colors.goldLight}>
        {lights.map((l, i) => (
          <Circle key={i} cx={l.x} cy={l.y} r={l.r} opacity={l.o} />
        ))}
      </G>
    </Svg>
  );
});

const styles = StyleSheet.create({
  svg: { width: '100%', aspectRatio: 400 / 90, marginTop: -6 },
});
