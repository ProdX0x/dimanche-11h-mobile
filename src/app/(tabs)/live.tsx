import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';

import { WaveRow } from '@/components/WaveRow';
import { WorldMap } from '@/components/WorldMap';
import { AppText, Button, SectionHeader, Screen } from '@/components/ui';
import { VISIBLE_CITIES } from '@/domain/cities';
import { contactWaves, liveWaves, sundayWaveWindow, upcomingWaves } from '@/domain/contacts';
import { useHome } from '@/hooks/useHome';
import { useNow } from '@/hooks/useNow';
import { useFormat } from '@/i18n/useFormat';
import { stat } from '@/services/stats';
import { colors, radius, spacing } from '@/theme';

const REPLAY_MS = 16_000;
const MAX_UPCOMING = 5;

/** Rejoue la vague du dimanche en accéléré : renvoie l'instant simulé, ou null. */
function useWaveReplay() {
  const [simulated, setSimulated] = useState<number | null>(null);
  const frame = useRef(0);
  const stop = () => {
    cancelAnimationFrame(frame.current);
    setSimulated(null);
  };
  const start = async () => {
    const window = sundayWaveWindow(VISIBLE_CITIES, Date.now());
    if (!window) return;
    const duration = (await AccessibilityInfo.isReduceMotionEnabled()) ? 1 : REPLAY_MS;
    const t0 = Date.now();
    const step = () => {
      const k = Math.min(1, (Date.now() - t0) / duration);
      setSimulated(window.from + (window.to - window.from) * k);
      if (k < 1) frame.current = requestAnimationFrame(step);
      else setTimeout(() => setSimulated(null), 1500);
    };
    frame.current = requestAnimationFrame(step);
  };
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  return { simulated, start, stop };
}

/** En direct : la bande dorée, les villes en contact et les prochaines. */
export default function LiveScreen() {
  const now = useNow();
  const f = useFormat();
  const home = useHome();
  const replay = useWaveReplay();
  const mapTime = replay.simulated ?? now;

  // Les listes changent à la minute : on évite de tout recalculer chaque seconde.
  const minute = Math.floor(now / 60_000);
  const waves = useMemo(() => contactWaves(VISIBLE_CITIES, minute * 60_000), [minute]);
  const live = liveWaves(waves, now);
  const upcoming = upcomingWaves(waves, now);
  const simulating = replay.simulated !== null;

  return (
    <Screen>
      <SectionHeader title={f.t('live.title')} lead={f.t('live.lead')} />

      <View style={styles.mapHead}>
        <AppText variant="callout" color="goldLight" style={styles.clock}>
          {f.t('live.clock', { date: f.weekday(mapTime, home.timeZone), time: f.time(mapTime, home.timeZone) })}
        </AppText>
        {/* « En contact » seulement quand une ville l'est vraiment : pas de faux direct. */}
        {simulating || live.length ? (
          <View style={[styles.badge, simulating && styles.badgeReplay]}>
            <AppText variant="caption" color={simulating ? 'onGold' : 'onLive'}>
              {simulating ? f.t('live.badgeReplay') : f.t('live.badgeLive')}
            </AppText>
          </View>
        ) : null}
      </View>
      <WorldMap at={mapTime} accessibilityLabel={f.t('live.title')} />

      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={styles.legendDotLive} />
          <AppText variant="caption" color="muted">
            {f.t('live.legendLive')}
          </AppText>
        </View>
        <View style={styles.legendItem}>
          <View style={styles.legendDot} />
          <AppText variant="caption" color="muted">
            {f.t('live.legendNext')}
          </AppText>
        </View>
      </View>
      {/* On peut se mettre en contact à tout moment : la méditation reste toujours accessible ici. */}
      <Button
        label={f.t('meditation.enter')}
        onPress={() => {
          stat('clic', 'meditation_debut');
          router.push('/meditation');
        }}
        style={styles.meditation}
        testID="wave-meditation"
      />
      <Button
        variant="link"
        label={simulating ? f.t('live.backToLive') : f.t('live.replay')}
        onPress={simulating ? replay.stop : () => void replay.start()}
        style={styles.replay}
      />

      <View style={styles.block}>
        <AppText variant="heading" color="goldLight" accessibilityRole="header">
          {f.t('live.inContactNow')}
        </AppText>
        {live.length ? (
          live.map((w) => <WaveRow key={w.start} wave={w} now={now} homeTimeZone={home.timeZone} layout="direct" />)
        ) : (
          <AppText variant="callout" color="muted">
            {f.t('live.nobodyNow', { countdown: upcoming[0] ? f.countdown(upcoming[0].start - now) : '' })}
          </AppText>
        )}
      </View>

      <View style={styles.block}>
        <AppText variant="heading" color="goldLight" accessibilityRole="header">
          {f.t('live.upcoming')}
        </AppText>
        {upcoming.slice(0, MAX_UPCOMING).map((w) => (
          <WaveRow key={w.start} wave={w} now={now} homeTimeZone={home.timeZone} layout="direct" />
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  // Sur un écran étroit (ou en anglais, « In contact now »), le badge passe sous l'heure
  // au lieu de déborder de l'écran (vu sur Galaxy S10, Android étroits et iPhone).
  mapHead: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
    columnGap: spacing.md,
    rowGap: spacing.sm,
  },
  clock: {
    backgroundColor: colors.overlay,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    fontVariant: ['tabular-nums'],
  },
  badge: {
    flexShrink: 0,
    backgroundColor: colors.live,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xxs,
  },
  badgeReplay: { backgroundColor: colors.goldLight },
  legend: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xl, marginVertical: spacing.md },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  legendDotLive: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.mapDotLive },
  legendDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.white, borderWidth: 3, borderColor: colors.whiteSoft },
  meditation: { alignSelf: 'center', minWidth: 240 },
  replay: { marginTop: spacing.sm },
  block: { marginTop: spacing.xl, gap: spacing.sm },
});
