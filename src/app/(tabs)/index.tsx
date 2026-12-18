import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EarthHorizon } from '@/components/EarthHorizon';
import { AppText, Button, Card, GoldRule, GoldText, Screen } from '@/components/ui';
import { JAPAN_TIME_ZONE, isLive, nextSundayContact } from '@/domain/time';
import { useHome } from '@/hooks/useHome';
import { useMeditationAvailable } from '@/hooks/useMeditationAvailable';
import { useNow } from '@/hooks/useNow';
import { useFormat } from '@/i18n/useFormat';
import { stat } from '@/services/stats';
import { imageGlow, spacing } from '@/theme';

/** Accueil : le dimanche 11h au Japon, et l'heure que ce sera chez moi. */
export default function JapanScreen() {
  const now = useNow();
  const insets = useSafeAreaInsets();
  const f = useFormat();
  const home = useHome();
  const showMeditation = useMeditationAvailable(now);

  const start = nextSundayContact(JAPAN_TIME_ZONE, now);
  const live = isLive(start, now);
  const relative = f.relative(start, home.timeZone);

  return (
    <Screen edgeToEdgeTop>
      <View style={[styles.hero, { paddingTop: insets.top + spacing.xxxl }]}>
        <Image
          source={require('@assets/images/rael-posture.png')}
          style={[styles.rael, { top: insets.top + spacing.sm }]}
          contentFit="contain"
          accessibilityLabel={f.t('common.rael')}
        />
        <Image
          source={require('@assets/images/symbole.png')}
          style={[styles.symbol, { top: insets.top + spacing.xl }]}
          contentFit="contain"
          accessible={false}
        />

        <AppText variant="overline" align="center" style={styles.day}>
          {f.t('home.day')}
        </AppText>
        <GoldRule>
          <AppText variant="display" accessibilityLabel={`11 ${f.t('home.hourSuffix')}`}>
            11
            <AppText variant="display" style={styles.suffix}>
              {f.t('home.hourSuffix')}
            </AppText>
          </AppText>
        </GoldRule>
        <AppText variant="title" align="center" style={styles.japan} accessibilityRole="header">
          {f.t('home.japan')}
        </AppText>
        <View style={styles.subtitles}>
          <AppText variant="callout" color="gold" align="center" style={styles.subtitle}>
            {f.t('home.subtitle')}
          </AppText>
          <AppText variant="caption" color="gold" align="center" style={styles.subtitle}>
            {f.t('home.reference')}
          </AppText>
        </View>

        <Card style={styles.card}>
          <AppText variant="overline" color="muted" align="center">
            {home.name ? f.t('home.atCity', { city: home.name }) : f.t('home.atYourPlace')}
          </AppText>
          <View style={styles.center}>
            <GoldText variant="display">{f.time(start, home.timeZone)}</GoldText>
          </View>
          <AppText variant="heading" align="center">
            {f.longDate(start, home.timeZone)}
            {relative ? <AppText variant="heading" color="gold">{`  ${relative}`}</AppText> : null}
          </AppText>
          <AppText variant="body" color={live ? 'live' : 'ink'} align="center" style={live && styles.liveText}>
            {live ? f.t('home.nowWithRael') : f.countdown(start - now)}
          </AppText>
          <Button variant="ghost" label={f.t('share.title')} onPress={() => router.push('/share')} style={styles.share} />
        </Card>

        <AppText variant="overline" color="gold" align="center" style={styles.footer}>
          {f.t('home.footerLine1')}
          {'\n'}
          {f.t('home.footerLine2')}
        </AppText>

        {showMeditation && (
          <Button
            label={f.t('meditation.enter')}
            onPress={() => {
              stat('clic', 'meditation_debut');
              router.push('/meditation');
            }}
            style={styles.meditation}
          />
        )}
      </View>
      <EarthHorizon />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { paddingBottom: spacing.sm },
  rael: { position: 'absolute', left: -spacing.md, width: 100, height: 72, ...imageGlow.goldSoft },
  symbol: { position: 'absolute', right: 0, width: 52, height: 52, ...imageGlow.gold },
  day: { letterSpacing: 7, fontSize: 17, marginBottom: -spacing.xs },
  suffix: { fontSize: 44 },
  japan: { letterSpacing: 9, marginTop: spacing.sm },
  subtitles: { marginTop: spacing.lg, marginBottom: spacing.xl, gap: spacing.xxs },
  subtitle: { letterSpacing: 1.6 },
  card: { alignItems: 'stretch', gap: spacing.xs, paddingVertical: spacing.xl },
  center: { alignItems: 'center' },
  liveText: { fontWeight: '500' },
  share: { marginTop: spacing.md, alignSelf: 'center' },
  footer: { marginTop: spacing.xl, lineHeight: 26 },
  meditation: { marginTop: spacing.lg, alignSelf: 'center', minWidth: 240 },
});
