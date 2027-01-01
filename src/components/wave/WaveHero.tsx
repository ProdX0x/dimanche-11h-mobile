import { useIsFocused } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, AppState, type LayoutChangeEvent, type LayoutRectangle, Pressable, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Svg, { Path } from 'react-native-svg';

import { AppText, GoldText, useScreenSize, useScreenViewport } from '@/components/ui';
import { WorldMap } from '@/components/WorldMap';
import zoneList from '@/data/waveZones.json';
import { VISIBLE_CITIES, cityName, countryName } from '@/domain/cities';
import { appNow, isDemoClock } from '@/domain/clock';
import { type ContactWave, liveWaves, upcomingWaves } from '@/domain/contacts';
import { JAPAN_TIME_ZONE } from '@/domain/time';
import { buildSundayWave, waveSunday, waveTimeAt } from '@/domain/wave';
import type { Home } from '@/hooks/useHome';
import { useFormat } from '@/i18n/useFormat';
import { colors, emblems, layout, radius, spacing, touch } from '@/theme';
import { MAP_ASPECT } from './EarthRenderer';
import { WaveCanvas } from './WaveCanvas';
import { WaveCitiesSheet } from './WaveCitiesSheet';
import { WaveEngine } from './WaveEngine';

/** Hauteur laissée sous le premier écran : le titre de la suite dépasse et invite à défiler. */
const PEEK = 46;
/** En dessous de cette hauteur visible, le titre s'efface et le globe monte entre les emblèmes. */
const TALL = 640;
/** Marge du halo autour du globe. */
const HALO_MARGIN = 12;
const MIN_GLOBE = 140;
/** Écran en largeur : part du globe, à gauche ; le reste est à droite. */
const GLOBE_SHARE = 0.52;
/** En largeur, place autour du globe pour que le vaisseau ne passe pas sur les textes de droite. */
const SHIP_ROOM = 1.18;
const PLAY = touch.min;

export interface WaveHeroProps {
  now: number;
  home: Home;
  /** Boutons sous la carte (méditation, revoir la vague). */
  children: (replay: { replaying: boolean; toggle: () => void }) => React.ReactNode;
}

const sameRect = (a: LayoutRectangle | null, b: LayoutRectangle) =>
  a !== null && a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;

/** Mesure la place d'un bloc, sans nouveau rendu si rien n'a bougé. */
function useRect() {
  const [rect, setRect] = useState<LayoutRectangle | null>(null);
  const onLayout = (e: LayoutChangeEvent) => {
    const next = e.nativeEvent.layout;
    setRect((prev) => (sameRect(prev, next) ? prev : next));
  };
  return [rect, onLayout] as const;
}

/** L'app est-elle au premier plan ? (OpenGL est interdit en arrière-plan sur iOS.) */
function useAppActive(): boolean {
  const [active, setActive] = useState(AppState.currentState !== 'background');
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => setActive(s === 'active'));
    return () => sub.remove();
  }, []);
  return active;
}

/**
 * Premier écran de La vague : le globe, la ville en contact, les heures, la petite carte et
 * les boutons, toujours visibles ensemble. En largeur, le globe passe à gauche.
 */
export function WaveHero({ now, home, children }: WaveHeroProps) {
  const f = useFormat();
  const viewport = useScreenViewport();
  const { scale } = useScreenSize();
  const focused = useIsFocused();
  const appActive = useAppActive();

  // --- Le dimanche et son moteur
  const minute = Math.floor(now / 60_000);
  const sunday = useMemo(() => waveSunday(VISIBLE_CITIES, minute * 60_000), [minute]);
  const homeId = home.city?.id;
  const wave = useMemo(() => buildSundayWave(VISIBLE_CITIES, sunday, homeId), [sunday, homeId]);
  const [engine] = useState(() => new WaveEngine(VISIBLE_CITIES, zoneList, home.city?.lon ?? 0));
  const [snapshot, setSnapshot] = useState({ mode: 'live', playing: false, index: -1, finished: false });
  const [opened, setOpened] = useState<{ contact: ContactWave; resume: boolean } | null>(null);
  const [flat, setFlat] = useState(false);

  const showFlat = useCallback(() => setFlat(true), []);

  useEffect(() => engine.setWave(wave), [engine, wave]);
  useEffect(() => engine.subscribe(setSnapshot), [engine]);
  useEffect(() => {
    if (isDemoClock) engine.setCalm(true);
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => engine.setCalm(reduce || isDemoClock));
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (reduce) => engine.setCalm(reduce));
    return () => sub.remove();
  }, [engine]);

  // --- Textes : un vrai contact en direct, ou le contact rejoué
  const replaying = snapshot.mode === 'replay';
  const live = liveWaves(wave.contacts, now);
  const current = replaying ? wave.contacts[snapshot.index] : live[live.length - 1];
  const next = replaying ? wave.contacts[0] : upcomingWaves(wave.contacts, now)[0];
  const shown = snapshot.finished && replaying ? undefined : (current ?? (replaying ? undefined : next));
  const time = !replaying ? now : snapshot.finished ? wave.to : (current?.start ?? waveTimeAt(wave, 0));

  let title = '';
  let line = '';
  let others = '';
  if (replaying && snapshot.finished) {
    title = f.t('wave.doneTitle');
    line = f.t('wave.doneText');
  } else if (current) {
    const [head, second, ...rest] = current.cities;
    title = head ? cityName(head, f.lang) : '';
    if (second) line = f.t('wave.sundayWith', { city: cityName(second, f.lang) });
    else if (head) line = f.t('wave.sundayIn', { country: countryName(head, f.lang) });
    if (rest.length) others = f.t('wave.others', { count: rest.length });
  } else if (next) {
    const name = next.cities[0] ? cityName(next.cities[0], f.lang) : '';
    title = replaying ? f.t('wave.arriving') : name;
    line = replaying ? f.t('wave.soonIn', { city: name }) : f.t('wave.next', { countdown: f.countdown(next.start - now) });
  }

  // --- Mise en page
  const width = Math.min(viewport.width, layout.maxWideWidth) - 2 * layout.screenPadding;
  const wide = viewport.width >= 560 && viewport.width > viewport.height * 1.1;
  const globeWidth = (width - spacing.xl) * GLOBE_SHARE;
  const sideWidth = width - spacing.xl - globeWidth;
  const tall = viewport.height >= TALL;
  const mapSpace = wide ? sideWidth : width;
  const mapWidth = Math.min(mapSpace, Math.max(76, Math.min(230, viewport.height * (wide ? 0.34 : tall ? 0.19 : 0.16))) * MAP_ASPECT);
  const [hero, onHero] = useRect();
  const [globeBox, onGlobe] = useRect();
  const [body, onBody] = useRect();
  const [side, onSide] = useRect();
  const [mapBox, onMap] = useRect();

  const margin = (viewport.width - (hero?.width ?? viewport.width)) / 2;
  const globe = globeBox
    ? {
        x: globeBox.x + globeBox.width / 2,
        y: globeBox.y + globeBox.height / 2,
        radius: Math.max(40, Math.min(globeBox.width / 2 / (wide ? SHIP_ROOM : 1) - 2, globeBox.height / 2 - HALO_MARGIN)),
      }
    : null;
  const map = side && mapBox ? { ...mapBox, x: side.x + mapBox.x, y: side.y + mapBox.y } : null;
  const ready = viewport.width > 0 && hero && body && globe && map;
  // La vue OpenGL commence tout en haut de l'écran : décalage entre elle et le bloc mesuré.
  const offset = { x: margin + (body?.x ?? 0), y: viewport.top + (body?.y ?? 0) };

  // --- Gestes
  const degreesPerPoint = 90 / (globe?.radius ?? 180);
  const turn = Gesture.Pan()
    .runOnJS(true)
    .activeOffsetX([-8, 8])
    .failOffsetY([-14, 14])
    .onStart(() => engine.grab())
    .onChange((e) => engine.rotate(-e.changeX * degreesPerPoint, e.changeY * degreesPerPoint))
    .onFinalize(() => engine.drop());
  const seek = (x: number) => engine.scrub((x / mapWidth) * 360 - 180);
  const slide = Gesture.Pan()
    .runOnJS(true)
    .activeOffsetX([-4, 4])
    .failOffsetY([-14, 14])
    .onUpdate((e) => seek(e.x))
    .onFinalize(() => engine.endScrub());
  const tap = Gesture.Tap()
    .runOnJS(true)
    .onEnd((e) => {
      seek(e.x);
      engine.endScrub();
    });

  const openCities = () => {
    if (shown) setOpened({ contact: shown, resume: engine.pause() });
  };
  const closeCities = () => {
    if (opened?.resume) engine.resume();
    setOpened(null);
  };

  const heading = (
    <View style={[styles.heading, { height: emblems.tabHeight * scale, marginHorizontal: 72 * scale }]}>
      <AppText
        variant="title"
        align="center"
        accessibilityRole="header"
        numberOfLines={1}
        adjustsFontSizeToFit
        // La ligne des emblèmes a une hauteur fixe : un texte plus grand qu'elle disparaîtrait sur iPhone.
        maxFontSizeMultiplier={1.15}
      >
        {replaying ? f.t('wave.title') : f.t('live.title')}
      </AppText>
    </View>
  );

  return (
    <View onLayout={onHero} style={[styles.hero, { minHeight: Math.max(0, viewport.height - PEEK) }]}>
      {ready && !flat ? (
        <WaveCanvas
          engine={engine}
          active={focused && appActive}
          width={viewport.width}
          // Le halo peut déborder en haut (sous l'heure) et un peu sous les boutons.
          height={hero.height + viewport.top + PEEK}
          globe={{ ...globe, x: globe.x + offset.x, y: globe.y + offset.y }}
          map={{ ...map, x: map.x + offset.x, y: map.y + offset.y }}
          onError={showFlat}
          style={{ left: -margin, top: -viewport.top }}
        />
      ) : null}

      {tall ? heading : null}
      <View
        // Quand l'écran tourne, le bloc est recréé : Android gardait sinon les anciennes largeurs (vu sur tablette).
        key={wide ? 'wide' : 'tall'}
        onLayout={onBody}
        style={[styles.body, wide && styles.bodyWide]}
        pointerEvents="box-none"
      >
        {/* Mesures prises sur des vues simples : le détecteur de gestes n'a pas de place à lui. */}
        <View onLayout={onGlobe} style={wide ? { width: globeWidth, minHeight: 200 } : styles.globe}>
          <GestureDetector gesture={turn}>
            <View style={styles.fill} accessible accessibilityRole="image" accessibilityLabel={f.t('wave.globe')} testID="wave-globe" />
          </GestureDetector>
        </View>

        <View onLayout={onSide} style={[styles.side, wide && [styles.sideWide, { width: sideWidth }]]}>
          <GoldText variant="city" align="center" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
            {title}
          </GoldText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={[line, others].filter(Boolean).join(' ')}
            accessibilityHint={shown ? f.t('wave.showCities') : undefined}
            disabled={!shown}
            hitSlop={spacing.sm}
            onPress={openCities}
            style={({ pressed }) => [styles.names, pressed && styles.pressed]}
            testID="wave-cities"
          >
            <AppText variant="callout" color="muted" numberOfLines={1} style={styles.shrink}>
              {line}
            </AppText>
            {shown ? <AppText variant="callout" color="goldLight" numberOfLines={1}>{`${others} ›`}</AppText> : null}
          </Pressable>
          <View style={styles.times}>
            {(
              [
                [f.t('wave.yourTime'), home.timeZone],
                [f.t('wave.japan'), JAPAN_TIME_ZONE],
              ] as const
            ).map(([label, zone]) => (
              <AppText key={zone + label} variant="callout" color="muted" numberOfLines={1} adjustsFontSizeToFit style={styles.time}>
                {label} <AppText variant="bodyStrong">{f.dayTime(time, zone)}</AppText>
              </AppText>
            ))}
          </View>

          {flat ? (
            // Appareil sans OpenGL : la carte simple d'avant, toujours juste.
            <View style={{ width: mapWidth }}>
              <WorldMap at={time} accessibilityLabel={f.t('live.title')} />
            </View>
          ) : (
            <View onLayout={onMap} style={{ width: mapWidth, height: mapWidth / MAP_ASPECT }}>
              <GestureDetector gesture={Gesture.Race(slide, tap)}>
                <View
                  style={styles.fill}
                  accessible
                  accessibilityRole="adjustable"
                  accessibilityLabel={f.t('wave.map')}
                  accessibilityValue={{ text: title }}
                  accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
                  onAccessibilityAction={(e) => engine.step(e.nativeEvent.actionName === 'increment' ? 1 : -1, appNow())}
                  testID="wave-map"
                />
              </GestureDetector>
            </View>
          )}

          <View style={styles.legend}>
            {(
              [
                ['live.legendLive', colors.waveLive],
                ['wave.legendDone', colors.waveDone],
                ['wave.legendNext', colors.waveNext],
              ] as const
            ).map(([key, color]) => (
              <View key={key} style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: color }]} />
                <AppText variant="caption" color="muted">
                  {f.t(key)}
                </AppText>
              </View>
            ))}
          </View>
          {children({ replaying, toggle: () => (replaying ? engine.backToLive() : engine.replay()) })}
        </View>

        {globe && !flat ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={snapshot.playing ? f.t('wave.pause') : f.t('wave.play')}
            onPress={() => engine.togglePlay()}
            hitSlop={spacing.xs}
            style={({ pressed }) => [
              styles.play,
              {
                left: Math.min(globeBox!.x + globeBox!.width - PLAY, globe.x + globe.radius * 0.72),
                top: Math.min(globeBox!.y + globeBox!.height - PLAY, globe.y + globe.radius * 0.62),
              },
              pressed && styles.pressed,
            ]}
            testID="wave-play"
          >
            <Svg width={18} height={18} viewBox="0 0 18 18" accessible={false}>
              <Path d={snapshot.playing ? 'M4 2h3.4v14H4zM10.6 2H14v14h-3.4z' : 'M4.5 1.8 16 9 4.5 16.2z'} fill={colors.goldLight} />
            </Svg>
          </Pressable>
        ) : null}
      </View>

      <WaveCitiesSheet contact={opened?.contact ?? null} homeTimeZone={home.timeZone} onClose={closeCities} />
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { width: '100%' },
  // Le titre se place entre Raël et le symbole, sur la même ligne.
  heading: { justifyContent: 'center' },
  fill: { flex: 1 },
  body: { flexGrow: 1 },
  bodyWide: { flexDirection: 'row', alignItems: 'stretch', gap: spacing.xl },
  globe: { flexGrow: 1, flexShrink: 1, flexBasis: MIN_GLOBE, minHeight: MIN_GLOBE },
  side: { alignItems: 'center' },
  sideWide: { justifyContent: 'center' },
  names: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, maxWidth: '100%', paddingVertical: 1 },
  shrink: { flexShrink: 1 },
  times: { flexDirection: 'row', justifyContent: 'center', columnGap: spacing.xl, maxWidth: '100%', marginBottom: spacing.sm },
  time: { flexShrink: 1, fontVariant: ['tabular-nums'] },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    columnGap: spacing.lg,
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  play: {
    position: 'absolute',
    width: PLAY,
    height: PLAY,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.glassTint,
    borderWidth: 1,
    borderColor: colors.chipBorder,
  },
  pressed: { opacity: 0.7 },
});
