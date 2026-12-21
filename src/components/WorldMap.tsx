import { memo, useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, Animated, StyleSheet } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { type City, VISIBLE_CITIES } from '@/domain/cities';
import { contactWaves, liveWaves, upcomingWaves } from '@/domain/contacts';
import { WORLD_LAND_PATH } from '@/data/worldMap';
import { isDemoClock } from '@/domain/clock';
import { colors } from '@/theme';

const WIDTH = 1000;
const TOP = 17;
const HEIGHT = 394;
const HOUR = 3_600_000;

const project = (lat: number, lon: number) => ({ x: ((lon + 180) / 360) * WIDTH, y: ((90 - lat) / 180) * 500 });

const GRATICULE = [
  ...Array.from({ length: 13 }, (_, i) => `M${i * 83} ${TOP}V${TOP + HEIGHT}`),
  ...[83.3, 166.7, 250, 333.3].map((y) => `M0 ${y}H${WIDTH}`),
].join('');

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/** Bande dorée : là où le soleil marque dimanche entre 11h00 et 11h30. */
function sundayBands(now: number): { x: number; width: number }[] {
  const h = (now % 86_400_000) / HOUR;
  const bands: { x: number; width: number }[] = [];
  for (const k of [-1, 0, 1]) {
    const lo1 = (11 - h) * 15 + 360 * k;
    const lo2 = (11.5 - h) * 15 + 360 * k;
    const mid = (lo1 + lo2) / 2;
    if (mid < -200 || mid > 200) continue;
    if (new Date(now + (mid / 15) * HOUR).getUTCDay() !== 0) continue;
    const x1 = ((lo1 + 180) / 360) * WIDTH;
    const x2 = ((lo2 + 180) / 360) * WIDTH;
    bands.push({ x: x1 - 28, width: x2 - x1 + 56 });
  }
  return bands;
}

function Halo({ x, y }: { x: number; y: number }) {
  const t = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    let loop: Animated.CompositeAnimation | undefined;
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      // Version de capture : halos fixes, sinon des dizaines d'animations empêchent le simulateur de se stabiliser.
      if (reduce || isDemoClock) return;
      loop = Animated.loop(Animated.timing(t, { toValue: 1, duration: 2000, useNativeDriver: false }));
      loop.start();
    });
    return () => loop?.stop();
  }, [t]);
  return (
    <AnimatedCircle
      cx={x}
      cy={y}
      r={t.interpolate({ inputRange: [0, 1], outputRange: [6, 16] })}
      opacity={t.interpolate({ inputRange: [0, 1], outputRange: [0.9, 0] })}
      fill="none"
      stroke={colors.goldLight}
      strokeWidth={2}
    />
  );
}

export interface WorldMapProps {
  /** Instant affiché (maintenant, ou instant simulé pendant la « vague »). */
  at: number;
  accessibilityLabel: string;
}

/** Carte du monde : villes en contact en doré, prochaines villes cerclées de blanc. */
export const WorldMap = memo(function WorldMap({ at, accessibilityLabel }: WorldMapProps) {
  const { liveIds, nextIds } = useMemo(() => {
    const waves = contactWaves(VISIBLE_CITIES, at);
    return {
      liveIds: new Set(liveWaves(waves, at).flatMap((w) => w.cities.map((c) => c.id))),
      nextIds: new Set(upcomingWaves(waves, at)[0]?.cities.map((c) => c.id) ?? []),
    };
  }, [at]);
  const bands = sundayBands(at);
  const dots = VISIBLE_CITIES.filter((c): c is City & { lat: number; lon: number } => c.lat !== undefined && c.lon !== undefined);

  return (
    <Svg viewBox={`0 ${TOP} ${WIDTH} ${HEIGHT}`} style={styles.map} accessibilityRole="image" accessibilityLabel={accessibilityLabel}>
      <Defs>
        <LinearGradient id="band" x1="0" x2="1">
          <Stop offset="0" stopColor={colors.goldLight} stopOpacity={0} />
          <Stop offset="0.5" stopColor={colors.goldLight} stopOpacity={0.55} />
          <Stop offset="1" stopColor={colors.goldLight} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Path d={GRATICULE} stroke={colors.mapStroke} strokeOpacity={0.08} strokeWidth={0.6} fill="none" />
      <Path d={WORLD_LAND_PATH} fill={colors.mapLand} fillOpacity={0.55} stroke={colors.mapStroke} strokeOpacity={0.35} strokeWidth={0.6} />
      {bands.map((b, i) => (
        <Rect key={i} x={b.x} y={TOP} width={b.width} height={HEIGHT} fill="url(#band)" />
      ))}
      <G>
        {dots.map((c) => {
          const { x, y } = project(c.lat, c.lon);
          if (liveIds.has(c.id)) return <Circle key={c.id} cx={x} cy={y} r={8.5} fill={colors.mapDotLive} />;
          if (nextIds.has(c.id))
            return (
              <G key={c.id}>
                <Circle cx={x} cy={y} r={9.5} fill={colors.white} fillOpacity={0.5} />
                <Circle cx={x} cy={y} r={5.5} fill={colors.white} />
              </G>
            );
          return <Circle key={c.id} cx={x} cy={y} r={4.5} fill={colors.mapDot} fillOpacity={0.9} />;
        })}
        {dots
          .filter((c) => liveIds.has(c.id))
          .map((c) => {
            const { x, y } = project(c.lat, c.lon);
            return <Halo key={`halo-${c.id}`} x={x} y={y} />;
          })}
      </G>
    </Svg>
  );
});

const styles = StyleSheet.create({
  map: { width: '100%', aspectRatio: WIDTH / HEIGHT },
});
