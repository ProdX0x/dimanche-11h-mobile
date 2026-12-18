import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { type ComponentRef, type Ref, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';

import { colors, fonts, gradients } from '@/theme';
import { AppText } from './ui';
import { GoldText } from './ui/GoldText';

export type ShareFormat = 'story' | 'square';

export interface ShareCardProps {
  ref?: Ref<ComponentRef<typeof View>>;
  format: ShareFormat;
  /** Largeur affichée ; l'image exportée fait toujours 1080 px de large. */
  width: number;
  texts: {
    day: string;
    hourSuffix: string;
    japan: string;
    subtitle: string;
    reference: string;
    atPlace: string;
    time: string;
    when: string;
    footer: string;
    url: string;
  };
}

/** Étoiles placées par un générateur stable : la même image à chaque fois. */
function makeStars(count: number) {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: count }, () => ({ x: rnd(), y: rnd(), r: rnd() < 0.12 ? 2.6 : 1.3, o: 0.25 + rnd() * 0.7 }));
}

/** Image « Partager mon heure », au style des carrousels (format story 9:16 ou carré). */
export function ShareCard({ ref, format, width, texts }: ShareCardProps) {
  const story = format === 'story';
  const height = story ? (width * 1920) / 1080 : width;
  const u = width / 1080; // 1 unité = 1 px de l'image finale
  const stars = useMemo(() => makeStars(story ? 190 : 120), [story]);
  const sz = (storyPx: number, squarePx: number) => (story ? storyPx : squarePx) * u;

  return (
    <View ref={ref} collapsable={false} style={{ width, height, overflow: 'hidden', backgroundColor: colors.background }}>
      <LinearGradient colors={gradients.share} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="earth" cx="50%" cy="0%" r="70%">
            <Stop offset="0" stopColor={colors.earthLight} />
            <Stop offset="0.3" stopColor={colors.earthMid} />
            <Stop offset="1" stopColor={colors.shareBottom} />
          </RadialGradient>
        </Defs>
        {stars.map((s, i) => (
          <Circle key={i} cx={s.x * width} cy={s.y * height} r={s.r * u} fill={colors.white} opacity={s.o} />
        ))}
        <Path
          d={`M0 ${height} L0 ${height * (story ? 0.94 : 1.04)} Q${width / 2} ${height * (story ? 0.82 : 0.83)} ${width} ${height * (story ? 0.94 : 1.04)} L${width} ${height} Z`}
          fill="url(#earth)"
          stroke={colors.earthRim}
          strokeOpacity={0.8}
          strokeWidth={3 * u}
        />
      </Svg>

      <Image
        source={require('@assets/images/symbole.png')}
        style={{ position: 'absolute', right: 90 * u, top: sz(110, 70), width: 120 * u, height: 120 * u }}
      />

      <View style={[styles.column, { paddingTop: sz(240, 100), paddingHorizontal: 80 * u }]}>
        <AppText
          align="center"
          style={{ fontFamily: fonts.regular, fontSize: sz(54, 44), lineHeight: sz(70, 56), letterSpacing: sz(24, 18), color: colors.ink }}
        >
          {texts.day}
        </AppText>
        <View style={[styles.row, { gap: 30 * u, marginTop: sz(10, 4) }]}>
          <View style={[styles.rule, { width: 160 * u }]} />
          <AppText style={{ fontFamily: fonts.regular, fontSize: sz(260, 170), lineHeight: sz(270, 176), color: colors.ink }}>
            11
            <AppText style={{ fontFamily: fonts.regular, fontSize: sz(160, 104), color: colors.ink }}>{texts.hourSuffix}</AppText>
          </AppText>
          <View style={[styles.rule, { width: 160 * u }]} />
        </View>
        <AppText
          align="center"
          style={{
            fontFamily: fonts.regular,
            fontSize: sz(120, 80),
            lineHeight: sz(130, 88),
            letterSpacing: sz(40, 30),
            color: colors.ink,
          }}
        >
          {texts.japan}
        </AppText>
        <AppText
          align="center"
          numberOfLines={1}
          adjustsFontSizeToFit
          style={{ fontFamily: fonts.regular, fontSize: sz(40, 32), lineHeight: sz(50, 40), color: colors.gold, marginTop: sz(40, 16) }}
        >
          {texts.subtitle}
        </AppText>
        {story && (
          <AppText
            align="center"
            numberOfLines={1}
            adjustsFontSizeToFit
            style={{ fontFamily: fonts.regular, fontSize: 30 * u, lineHeight: 40 * u, color: colors.gold, marginTop: 8 * u }}
          >
            {texts.reference}
          </AppText>
        )}

        <View
          style={[
            styles.card,
            {
              marginTop: sz(60, 26),
              minHeight: sz(520, 0),
              justifyContent: 'center',
              paddingVertical: sz(56, 30),
              borderRadius: 44 * u,
              borderWidth: 2 * u,
            },
          ]}
        >
          <AppText
            align="center"
            numberOfLines={1}
            adjustsFontSizeToFit
            style={{ fontFamily: fonts.regular, fontSize: sz(44, 34), lineHeight: sz(56, 44), color: colors.muted }}
          >
            {texts.atPlace}
          </AppText>
          <GoldText style={{ fontFamily: fonts.medium, fontSize: sz(230, 130), lineHeight: sz(260, 150) }}>{texts.time}</GoldText>
          <AppText
            align="center"
            numberOfLines={1}
            adjustsFontSizeToFit
            style={{ fontFamily: fonts.regular, fontSize: sz(52, 38), lineHeight: sz(64, 48), color: colors.ink }}
          >
            {texts.when}
          </AppText>
        </View>

        <AppText
          align="center"
          numberOfLines={1}
          adjustsFontSizeToFit
          style={{ fontFamily: fonts.regular, fontSize: sz(44, 32), lineHeight: sz(56, 42), color: colors.gold, marginTop: sz(70, 28) }}
        >
          {texts.footer}
        </AppText>
        <AppText
          align="center"
          style={{ fontFamily: fonts.medium, fontSize: sz(40, 30), lineHeight: sz(52, 40), color: colors.ink, marginTop: sz(20, 8) }}
        >
          {texts.url}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  column: { flex: 1, alignItems: 'stretch' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  rule: { height: 2, backgroundColor: colors.gold },
  card: { alignItems: 'center', backgroundColor: colors.cardStrong, borderColor: colors.cardBorderStrong },
});
