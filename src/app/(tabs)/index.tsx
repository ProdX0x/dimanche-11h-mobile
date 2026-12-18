import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { EarthHorizon } from '@/components/EarthHorizon';
import { AppText, Button, Card, GoldRule, GoldText, Screen, useContentTopInset } from '@/components/ui';
import { JAPAN_TIME_ZONE, isLive, nextSundayContact } from '@/domain/time';
import { useHome } from '@/hooks/useHome';
import { useMeditationAvailable } from '@/hooks/useMeditationAvailable';
import { useNow } from '@/hooks/useNow';
import { useFormat } from '@/i18n/useFormat';
import { stat } from '@/services/stats';
import { spacing } from '@/theme';

/** Hauteur commune des deux emblèmes du haut. */
const EMBLEM_HEIGHT = 64;
/** Proportions de la photo de Raël (400 × 287). */
const RAEL_RATIO = 400 / 287;

/** Accueil : le dimanche 11h au Japon, et l'heure que ce sera chez moi. */
export default function JapanScreen() {
  const now = useNow();
  const contentTop = useContentTopInset();
  const f = useFormat();
  const home = useHome();
  const showMeditation = useMeditationAvailable(now);

  const start = nextSundayContact(JAPAN_TIME_ZONE, now);
  const live = isLive(start, now);
  const relative = f.relative(start, home.timeZone);

  return (
    <Screen edgeToEdgeTop>
      <View style={[styles.hero, { paddingTop: contentTop + spacing.md }]}>
        {/* Bandeau : Raël et le symbole, même hauteur, même axe, mêmes marges. */}
        <View style={styles.emblems}>
          <Image
            source={require('@assets/images/rael-posture.png')}
            style={styles.rael}
            contentFit="contain"
            contentPosition="left"
            accessibilityLabel={f.t('common.rael')}
          />
          <Image source={require('@assets/images/symbole.png')} style={styles.symbol} contentFit="contain" accessible={false} />
        </View>

        {/* Titre : trois lignes, un seul rythme vertical. */}
        <View style={styles.title} accessibilityRole="header">
          <AppText variant="overline" align="center" style={styles.day}>
            {f.t('home.day')}
          </AppText>
          <GoldRule width={36}>
            <View style={styles.hourRow} accessible accessibilityLabel={`11 ${f.t('home.hourSuffix')}`}>
              <AppText variant="display" style={styles.hour}>
                11
              </AppText>
              <AppText variant="display" style={styles.suffix}>
                {f.t('home.hourSuffix')}
              </AppText>
            </View>
          </GoldRule>
          <AppText variant="title" align="center" style={styles.japan}>
            {f.t('home.japan')}
          </AppText>
        </View>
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
          <View style={[styles.center, styles.time]}>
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
  emblems: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: EMBLEM_HEIGHT,
  },
  // Même hauteur visuelle : la photo (plus large que haute) et le symbole (carré).
  rael: { height: EMBLEM_HEIGHT, width: EMBLEM_HEIGHT * RAEL_RATIO },
  symbol: { height: EMBLEM_HEIGHT - spacing.sm, width: EMBLEM_HEIGHT - spacing.sm },
  title: { alignItems: 'center', marginTop: spacing.lg, gap: spacing.xs },
  day: { letterSpacing: 7, fontSize: 16, lineHeight: 20 },
  hourRow: { flexDirection: 'row', alignItems: 'baseline' },
  hour: { fontSize: 76, lineHeight: 80 },
  suffix: { fontSize: 40, lineHeight: 80, marginLeft: spacing.xxs },
  japan: { letterSpacing: 9 },
  subtitles: { marginTop: spacing.lg, marginBottom: spacing.xl, gap: spacing.xxs },
  subtitle: { letterSpacing: 1.2 },
  card: { alignItems: 'stretch', gap: spacing.xs, paddingVertical: spacing.xl },
  center: { alignItems: 'center' },
  time: { marginTop: spacing.md },
  liveText: { fontWeight: '500' },
  share: { marginTop: spacing.md, alignSelf: 'center' },
  footer: { marginTop: spacing.xl, lineHeight: 26 },
  meditation: { marginTop: spacing.lg, alignSelf: 'center', minWidth: 240 },
});
