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
/** Sans vidéo (animations réduites, lecteur en panne) : temps d'affichage du symbole terminé. */
const STILL_MS = 1000;
/** Si la vidéo ne démarre pas (décodeur absent, téléphone saturé), le symbole terminé prend sa place. */
const START_LIMIT_MS = 2000;
/** Dans tous les cas, une app chargée n'attend jamais plus longtemps. */
const READY_LIMIT_MS = 5000;

function setUpPlayer(player: VideoPlayer) {
  player.muted = true;
  player.loop = false;
  // Sans son : ne jamais couper la musique ou la radio de la personne.
  player.audioMixingMode = 'mixWithOthers';
  player.timeUpdateEventInterval = 0.1;
}

function setRate(player: VideoPlayer, rate: number) {
  player.playbackRate = rate;
}

interface OpeningProps {
  /** Réglages et polices sont chargés : le tracé peut finir à son rythme. */
  loaded: boolean;
  /** L'app est affichée sous l'ouverture : le fondu peut commencer. */
  appShown: boolean;
  /**
   * Le symbole est entier et immobile : c'est le moment de construire l'app dessous.
   * Ce travail occupe le téléphone ; fait pendant le tracé, il le ferait saccader.
   */
  onDrawn: () => void;
  /** L'ouverture a entièrement disparu. */
  onClosed: () => void;
}

/** Au-delà, sur tablette et ordinateur, la vidéo perdrait sa netteté. */
const MAX_SIDE = 760;

/**
 * Ouverture animée : le symbole se dessine en or sur noir, pendant que l'app se charge, puis se fond dans l'accueil.
 * L'écran système (noir, lui aussi) laisse la place à la vidéo sans couture.
 */
export function Opening({ loaded, appShown, onDrawn, onClosed }: OpeningProps) {
  const { width, height } = useWindowDimensions();
  const side = Math.min(width, height, MAX_SIDE);

  const player = useVideoPlayer(VIDEO, setUpPlayer);
  const [opacity] = useState(() => new Animated.Value(1));
  const [waited, setWaited] = useState(0);
  const [shown, setShown] = useState(false);
  const [mode, setMode] = useState<'waiting' | 'video' | 'still'>('waiting');
  const [finished, setFinished] = useState(false);
  const [lastFrameReady, setLastFrameReady] = useState(false);
  const startedAt = useRef(0);
  const rate = useRef(1);

  const finish = useCallback(() => setFinished(true), []);
  const showStill = useCallback(() => setMode((current) => (current === 'waiting' ? 'still' : current)), []);

  // L'écran système s'efface d'abord, la vidéo part ensuite : sinon son début se jouerait caché.
  const onLayout = useCallback(() => {
    void SplashScreen.hideAsync().finally(() => {
      setWaited(secondsSinceLaunch());
      setShown(true);
    });
  }, []);

  useEffect(() => {
    if (!shown) return;
    let mounted = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (!mounted) return;
      if (reduce) showStill();
      else player.play();
    });
    const timer = setTimeout(showStill, START_LIMIT_MS);
    return () => {
      mounted = false;
      clearTimeout(timer);
    };
  }, [shown, player, showStill]);

  useEventListener(player, 'playToEnd', finish);
  useEventListener(player, 'statusChange', ({ status }) => {
    if (status === 'error') showStill();
  });
  useEventListener(player, 'timeUpdate', ({ currentTime }) => {
    if (currentTime <= 0) return;
    if (!startedAt.current) {
      startedAt.current = Date.now() - currentTime * 1000;
      setMode((current) => (current === 'waiting' ? 'video' : current));
    }
    const elapsed = (Date.now() - startedAt.current) / 1000;
    const next = openingRate({ position: currentTime, elapsed, ready: loaded, waited });
    // Ne toucher au lecteur que si la vitesse change : chaque réglage inutile risquerait une saccade.
    if (next !== rate.current) {
      rate.current = next;
      setRate(player, next);
    }
  });

  useEffect(() => {
    if (mode !== 'still') return;
    const timer = setTimeout(finish, STILL_MS);
    return () => clearTimeout(timer);
  }, [mode, finish]);

  useEffect(() => {
    if (!loaded) return;
    const timer = setTimeout(() => {
      finish();
      setLastFrameReady(true);
    }, READY_LIMIT_MS);
    return () => clearTimeout(timer);
  }, [loaded, finish]);

  // La vidéo reste en place tant que sa dernière image n'est pas prête à la remplacer.
  const showLastFrame = lastFrameReady && (finished || mode === 'still');
  useEffect(() => {
    if (showLastFrame) onDrawn();
  }, [showLastFrame, onDrawn]);

  const closing = appShown && finished && showLastFrame;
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
    <Animated.View testID="opening" style={[StyleSheet.absoluteFill, styles.root, { opacity }]} onLayout={onLayout}>
      {/* Toucher l'écran passe l'ouverture. */}
      <Pressable style={styles.center} onPress={finish} accessible={false}>
        {showLastFrame ? null : (
          <VideoView
            player={player}
            style={square}
            contentFit="contain"
            nativeControls={false}
            // Dessinée avec le reste de l'écran : aucun trou noir si Android recalcule la fenêtre.
            surfaceType="textureView"
            allowsVideoFrameAnalysis={false}
            pointerEvents="none"
          />
        )}
        {/* Dernière image, identique à la fin de la vidéo : c'est elle qui se fond dans l'app. */}
        <Image
          source={LAST_FRAME}
          style={[square, styles.lastFrame, { opacity: showLastFrame ? 1 : 0 }]}
          contentFit="contain"
          priority="high"
          onLoad={() => setLastFrameReady(true)}
          onError={() => setLastFrameReady(true)}
        />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: colors.opening },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  lastFrame: { position: 'absolute' },
});
