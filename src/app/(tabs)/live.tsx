import { router } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { WaveRow } from '@/components/WaveRow';
import { AppText, Button, Columns, Screen, useScreenSize } from '@/components/ui';
import { WaveHero } from '@/components/wave/WaveHero';
import { VISIBLE_CITIES } from '@/domain/cities';
import { contactWaves, liveWaves, upcomingWaves } from '@/domain/contacts';
import { useHome } from '@/hooks/useHome';
import { useNow } from '@/hooks/useNow';
import { useFormat } from '@/i18n/useFormat';
import { stat } from '@/services/stats';
import { spacing } from '@/theme';

const MAX_UPCOMING = 5;

/** La vague : le globe du dimanche 11h, les villes en contact et les prochaines. */
export default function LiveScreen() {
  const now = useNow();
  const f = useFormat();
  const home = useHome();
  const { columns } = useScreenSize();

  // Les listes changent à la minute : on évite de tout recalculer chaque seconde.
  const minute = Math.floor(now / 60_000);
  const waves = useMemo(() => contactWaves(VISIBLE_CITIES, minute * 60_000), [minute]);
  const live = liveWaves(waves, now);
  const upcoming = upcomingWaves(waves, now);

  return (
    <Screen immersive>
      <WaveHero now={now} home={home}>
        {({ replaying, toggle }) => (
          <>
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
            <Button variant="link" label={replaying ? f.t('live.backToLive') : f.t('live.replay')} onPress={toggle} testID="wave-replay" />
          </>
        )}
      </WaveHero>

      {live.length ? (
        <View style={styles.block}>
          <AppText variant="heading" color="goldLight" accessibilityRole="header">
            {f.t('live.inContactNow')}
          </AppText>
          <Columns>
            {live.map((w) => (
              <WaveRow key={w.start} wave={w} now={now} homeTimeZone={home.timeZone} layout="direct" />
            ))}
          </Columns>
        </View>
      ) : null}

      <View style={styles.block}>
        <AppText variant="heading" color="goldLight" accessibilityRole="header">
          {f.t('live.upcoming')}
        </AppText>
        <Columns>
          {upcoming.slice(0, columns === 2 ? MAX_UPCOMING + 1 : MAX_UPCOMING).map((w) => (
            <WaveRow key={w.start} wave={w} now={now} homeTimeZone={home.timeZone} layout="direct" />
          ))}
        </Columns>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  meditation: { alignSelf: 'center', minWidth: 250 },
  block: { gap: spacing.sm, marginBottom: spacing.xl },
});
