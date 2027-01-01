import { useEventListener } from 'expo';
import { Image } from 'expo-image';
import * as SplashScreen from 'expo-splash-screen';
import { type VideoPlayer, VideoView, useVideoPlayer } from 'expo-video';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, StyleSheet, useWindowDimensions } from 'react-native';

import { colors } from '@/theme';
import { openingRate, secondsSinceLaunch } from './openingPace';

const VIDEO = require('../../../assets/video/opening.mp4');
const LAST_FRAME = require('../../../assets/video/opening-end.webp');

const FADE_MS = 450;
/** Animations réduites : temps d'affichage du symbole terminé. */
const STILL_MS = 1000;
/** Si la vidéo ne démarre pas (décodeur absent, téléphone saturé), l'app s'ouvre sans elle. */
const START_LIMIT_MS = 2500;
/** Dans tous les cas, l'app prête n'attend jamais plus longtemps. */
const READY_LIMIT_MS = 5000;

function setUpPlayer(player: VideoPlayer) {
  player.muted = true;
  player.loop = false;
  // Sans son : ne jamais couper la musique ou la radio de la personne.
  player.audioMixingMode = 'mixWithOthers';
  player.timeUpdateEventInterval = 0.1;
  player.play();
}

function setRate(player: VideoPlayer, rate: number) {
  player.playbackRate = rate;
}

interface OpeningProps {
  /** L'app est chargée : elle peut apparaître dès la fin du tracé. */
  ready: boolean;
  /** L'ouverture a entièrement disparu. */
  onClosed: () => void;
}

/**
 * Ouverture animée : le symbole se dessine en or sur noir, au-dessus de l'app qui se prépare dessous.
 * L'écran système (noir, lui aussi) laisse la place à la vidéo sans couture.
 */
export function Opening({ ready, onClosed }: OpeningProps) {
  const { width, height } = useWindowDimensions();
  const side = Math.min(width, height);

  const player = useVideoPlayer(VIDEO, setUpPlayer);
  const [opacity] = useState(() => new Animated.Value(1));
  const [started, setStarted] = useState(false);
  const [startFailed, setStartFailed] = useState(false);
  const [finished, setFinished] = useState(false);
  const [waited] = useState(secondsSinceLaunch);
  const [still, setStill] = useState(false);
  const startedAt = useRef(0);
  const rate = useRef(1);

  const finish = useCallback(() => setFinished(true), []);

  useEventListener(player, 'playToEnd', finish);
  useEventListener(player, 'statusChange', ({ status }) => {
    if (status === 'error') finish();
  });
  useEventListener(player, 'timeUpdate', ({ currentTime }) => {
    if (currentTime <= 0) return;
    if (!startedAt.current) {
      startedAt.current = Date.now() - currentTime * 1000;
      setStarted(true);
    }
    const next = openingRate({ position: currentTime, elapsed: (Date.now() - startedAt.current) / 1000, ready, waited });
    // Ne toucher au lecteur que si la vitesse change : chaque réglage inutile risquerait une saccade.
    if (next !== rate.current) {
      rate.current = next;
      setRate(player, next);
    }
  });

  // Animations réduites (réglage du téléphone) : le symbole terminé, sans tracé animé.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (!reduce) return;
      setStill(true);
      timer = setTimeout(finish, STILL_MS);
    });
    return () => clearTimeout(timer);
  }, [finish]);

  useEffect(() => {
    if (started) return;
    const timer = setTimeout(() => setStartFailed(true), START_LIMIT_MS);
    return () => clearTimeout(timer);
  }, [started]);

  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(finish, READY_LIMIT_MS);
    return () => clearTimeout(timer);
  }, [ready, finish]);

  const ended = finished || (startFailed && !started);
  const closing = ready && ended;
  useEffect(() => {
    if (!closing) return;
    const fade = Animated.timing(opacity, {
      toValue: 0,
      duration: FADE_MS,
      easing: Easing.inOut(Easing.quad),
      useNativeDriver: true,
      isInteraction: false,
    });
    fade.start(({ finished: done }) => done && onClosed());
    return () => fade.stop();
  }, [closing, opacity, onClosed]);

  const square = { width: side, height: side };
  return (
    <Animated.View
      testID="opening"
      style={[StyleSheet.absoluteFill, styles.root, { opacity }]}
      onLayout={() => void SplashScreen.hideAsync()}
    >
      {/* Toucher l'écran passe l'ouverture. */}
      <Pressable style={styles.center} onPress={finish} accessible={false}>
        {ended || still ? null : (
          <VideoView
            player={player}
            style={square}
            contentFit="contain"
            nativeControls={false}
            allowsVideoFrameAnalysis={false}
            pointerEvents="none"
          />
        )}
        {/* Dernière image, identique à la fin de la vidéo : c'est elle qui se fond dans l'app. */}
        <Image source={LAST_FRAME} style={[square, styles.lastFrame, { opacity: ended || still ? 1 : 0 }]} contentFit="contain" />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: colors.opening },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  lastFrame: { position: 'absolute' },
});
