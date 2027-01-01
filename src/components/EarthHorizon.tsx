import { memo, useMemo } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';

import { colors } from '@/theme';

/** Dessin d'origine : 400 × 90. */
const WIDTH = 400;
const HEIGHT = 90;
/** Sur un écran large, l'horizon s'aplatit au lieu de prendre la place du texte. */
const MAX_SHARE = 0.14;

/** Courbe de la Terre et ses lumières, sous l'accueil : toute la largeur de l'écran. */
export const EarthHorizon = memo(function EarthHorizon() {
  const window = useWindowDimensions();
  const width = window.width;
  const height = Math.min((width * HEIGHT) / WIDTH, window.height * MAX_SHARE);
  // Les lumières restent rondes : on étire leur place, pas leur forme.
  const sx = width / WIDTH;
  const sy = height / HEIGHT;
  const lights = useMemo(() => {
    let s = 42;
    const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    return Array.from({ length: 70 }, () => {
      const x = 110 + rnd() * 250;
      const base = 90 - 82 * (1 - ((x - 200) / 220) ** 2);
      return { x, y: base + 4 + rnd() * (90 - base - 4), r: 0.4 + rnd() * 0.9, o: 0.4 + rnd() * 0.6 };
    });
  }, []);

  const curve = `M${-20 * sx} ${height} Q${200 * sx} ${8 * sy} ${420 * sx} ${height}`;

  return (
    <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={styles.svg} accessible={false}>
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
      <Path d={`${curve}Z`} fill="url(#earth)" />
      <Path d={curve} fill="none" stroke="url(#rim)" strokeWidth={1.4 * sy} />
      <G fill={colors.goldLight}>
        {lights.map((l, i) => (
          <Circle key={i} cx={l.x * sx} cy={l.y * sy} r={l.r * sy} opacity={l.o} />
        ))}
      </G>
    </Svg>
  );
});

const styles = StyleSheet.create({
  svg: { alignSelf: 'center', marginTop: -6 },
});
