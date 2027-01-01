import { useEventListener } from 'expo';
import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import { Image } from 'expo-image';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, AppState, Easing, Pressable, StyleSheet, Vibration, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

import { AppText, Button, StarrySky, useScreenSize } from '@/components/ui';
import { useFormat } from '@/i18n/useFormat';
import { endMeditationQuiet, startMeditationQuiet } from '@/services/notifications';
import { stat } from '@/services/stats';
import { useSettings } from '@/state/SettingsProvider';
import { colors, gradients, motion, spacing } from '@/theme';

type Phase = 'voice' | 'contact' | 'finished';
const KEEP_AWAKE_TAG = 'meditation';
const END_VIBRATION = [0, 120, 80, 120];
/** Durée maximale de la voix guidée, pour couper les rappels jusqu'à la fin du contact (avec marge). */
const VOICE_MAX_MS = 10 * 60_000;

/** Halo doré qui respire : 4 s d'inspiration, 6 s d'expiration. */
function useBreath() {
  const scale = useState(() => new Animated.Value(0.62))[0];
  useEffect(() => {
    let loop: Animated.CompositeAnimation | undefined;
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce) return;
      loop = Animated.loop(
        Animated.sequence([
          Animated.timing(scale, { toValue: 1, duration: motion.breath * 0.4, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
          Animated.timing(scale, {
            toValue: 0.62,
            duration: motion.breath * 0.6,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
      );
      loop.start();
    });
    return () => loop?.stop();
  }, [scale]);
  return { transform: [{ scale }], opacity: scale.interpolate({ inputRange: [0.62, 1], outputRange: [0.45, 0.95] }) };
}

/** Texte qui s'efface puis réapparaît quand il change. */
function FadingText({ text }: { text: string }) {
  const opacity = useState(() => new Animated.Value(0))[0];
  const [shown, setShown] = useState(text);
  useEffect(() => {
    Animated.timing(opacity, { toValue: 0, duration: motion.slow, useNativeDriver: true }).start(() => {
      setShown(text);
      Animated.timing(opacity, { toValue: 1, duration: motion.fade, useNativeDriver: true }).start();
    });
  }, [text, opacity]);
  return (
    <Animated.View style={{ opacity }} accessibilityLiveRegion="polite">
      <AppText variant="heading" color="goldLight" align="center" style={styles.text}>
        {shown}
      </AppText>
    </Animated.View>
  );
}

/**
 * Méditation : la voix guidée de Stéphane, puis le contact en silence pendant la durée choisie.
 * La fin est signalée par une vibration seulement (pas de son).
 */
export default function MeditationScreen() {
  const f = useFormat();
  const insets = useSafeAreaInsets();
  const { scale } = useScreenSize();
  const halo = HALO * scale;
  const { settings } = useSettings();
  const player = useAudioPlayer(require('@assets/audio/voix-guidee.mp3'));
  const [phase, setPhase] = useState<Phase>('voice');
  const endAt = useRef<number | null>(null);
  const breath = useBreath();

  // Lecture même en mode silencieux et écran verrouillé.
  useEffect(() => {
    void setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true }).then(() => player.play());
  }, [player]);

  // Pas de rappel pendant la méditation : coupés à l'ouverture, reprogrammés à la sortie ou à la fin.
  const meditating = phase !== 'finished';
  useEffect(() => {
    if (!meditating) return;
    void startMeditationQuiet(Date.now() + VOICE_MAX_MS + settings.meditationMinutes * 60_000);
    return () => endMeditationQuiet();
  }, [meditating, settings.meditationMinutes]);

  useEffect(() => {
    // L'écran reste allumé pendant la voix et le contact, puis se remet en veille à la fin.
    if (!settings.meditationKeepAwake || phase === 'finished') return;
    void activateKeepAwakeAsync(KEEP_AWAKE_TAG);
    return () => void deactivateKeepAwake(KEEP_AWAKE_TAG);
  }, [settings.meditationKeepAwake, phase]);

  const finish = useCallback(() => {
    endAt.current = null;
    setPhase('finished');
    Vibration.vibrate(END_VIBRATION);
    stat('clic', 'meditation_fin');
  }, []);

  // Fin de la voix : début du contact en silence.
  useEventListener(player, 'playbackStatusUpdate', (status) => {
    if (!status.didJustFinish) return;
    endAt.current = Date.now() + settings.meditationMinutes * 60_000;
    setPhase((p) => (p === 'voice' ? 'contact' : p));
  });

  // Minuteur du contact, fiable même si l'app est passée en arrière-plan.
  useEffect(() => {
    if (phase !== 'contact') return;
    const check = () => endAt.current !== null && Date.now() >= endAt.current && finish();
    const id = setInterval(check, 1000);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && check());
    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, [phase, finish]);

  const close = () => {
    if (phase !== 'finished') stat('clic', 'meditation_abandon');
    player.pause();
    router.back();
  };

  const message =
    phase === 'voice' ? f.t('meditation.settle') : phase === 'contact' ? f.t('meditation.inContact') : f.t('meditation.finished');

  return (
    <View style={styles.root}>
      <LinearGradient colors={gradients.meditation} locations={[0, 0.6, 1]} style={StyleSheet.absoluteFill} />
      <View style={styles.stars}>
        <StarrySky count={70} seed={11} />
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={f.t('common.close')}
        onPress={close}
        hitSlop={12}
        style={[styles.close, { top: insets.top + spacing.md }]}
      >
        <AppText variant="title" style={styles.closeText}>
          ×
        </AppText>
      </Pressable>

      <View style={[styles.center, { width: halo, height: halo }]}>
        <Animated.View style={[styles.halo, { width: halo, height: halo }, breath]}>
          <Svg width={halo} height={halo} viewBox={`0 0 ${HALO} ${HALO}`} accessible={false}>
            <Defs>
              <RadialGradient id="halo" cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor={colors.goldLight} stopOpacity={0.55} />
                <Stop offset="0.38" stopColor={colors.gold} stopOpacity={0.22} />
                <Stop offset="0.7" stopColor={colors.gold} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Circle cx={HALO / 2} cy={HALO / 2} r={HALO / 2} fill="url(#halo)" />
          </Svg>
        </Animated.View>
        <Image
          source={require('@assets/images/symbole.png')}
          style={{ width: halo * 0.38, height: halo * 0.38 }}
          contentFit="contain"
          accessible={false}
        />
      </View>
      <FadingText text={message} />
      {phase === 'finished' && <Button label={f.t('meditation.back')} onPress={close} style={styles.back} />}
      <Image
        source={require('@assets/images/rael-posture.png')}
        style={[styles.rael, { width: 96 * scale, height: 70 * scale, bottom: insets.bottom + spacing.xl }]}
        contentFit="contain"
        accessible={false}
      />
    </View>
  );
}

const HALO = 300;
const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.backgroundDeep },
  stars: { ...StyleSheet.absoluteFill, opacity: 0.5 },
  close: { position: 'absolute', right: spacing.lg, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  closeText: { color: colors.muted, opacity: 0.5 },
  center: { alignItems: 'center', justifyContent: 'center' },
  halo: { position: 'absolute' },
  text: { marginTop: spacing.xl + spacing.xs, paddingHorizontal: spacing.xl + spacing.xs, minHeight: 56, letterSpacing: 1 },
  back: { marginTop: spacing.lg + spacing.xs, minWidth: 200 },
  rael: { position: 'absolute', opacity: 0.55 },
});
