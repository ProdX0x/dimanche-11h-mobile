import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { EarthHorizon } from '@/components/EarthHorizon';
import { SkyEmblems } from '@/components/SkyEmblems';
import { AppText, Button, Card, GoldRule, GoldText, Screen } from '@/components/ui';
import { JAPAN_TIME_ZONE, isLive, nextSundayContact } from '@/domain/time';
import { useHome } from '@/hooks/useHome';
import { useMeditationAvailable } from '@/hooks/useMeditationAvailable';
import { useNow } from '@/hooks/useNow';
import { useFormat } from '@/i18n/useFormat';
import { stat } from '@/services/stats';
import { emblems, layout, spacing } from '@/theme';

/** Accueil : le dimanche 11h au Japon, et l'heure que ce sera chez moi. Tient sur un seul écran. */
export default function JapanScreen() {
  const now = useNow();
  const f = useFormat();
  const home = useHome();
  const showMeditation = useMeditationAvailable(now);

  const start = nextSundayContact(JAPAN_TIME_ZONE, now);
  const live = isLive(start, now);
  const relative = f.relative(start, home.timeZone);

  return (
    <Screen fit>
      <View style={styles.page}>
        {/* 1. Titre, avec Raël et le symbole flottant dans le ciel sur la ligne du 11H. */}
        <View style={styles.top}>
          <View style={styles.title} accessibilityRole="header">
            <AppText variant="overline" align="center" style={styles.day}>
              {f.t('home.day')}
            </AppText>
            <View style={styles.hourLine}>
              <SkyEmblems height={emblems.homeHeight} style={styles.emblems} />
              <GoldRule width={22}>
                <View style={styles.hourRow} accessible accessibilityLabel={`11 ${f.t('home.hourSuffix')}`}>
                  <AppText variant="display" style={styles.hour}>
                    11
                  </AppText>
                  <AppText variant="display" style={styles.suffix}>
                    {f.t('home.hourSuffix')}
                  </AppText>
                </View>
              </GoldRule>
            </View>
            <AppText variant="title" align="center" style={styles.japan} testID="home-japan">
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
        </View>

        {/* 2. Le seul panneau de verre : l'heure chez moi. */}
        <Card style={styles.card}>
          <AppText variant="overline" color="muted" align="center">
            {home.name ? f.t('home.atCity', { city: home.name }) : f.t('home.atYourPlace')}
          </AppText>
          <View style={styles.time}>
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

        {/* 3. Phrase finale, méditation (le dimanche) et horizon de la Terre, au-dessus des onglets. */}
        <View style={styles.bottom}>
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
          <View style={styles.earth}>
            <EarthHorizon />
          </View>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  // Trois blocs répartis sur toute la hauteur visible : rien ne déborde, rien ne défile.
  page: { flex: 1, justifyContent: 'space-between', paddingTop: spacing.sm, gap: spacing.md },
  top: { gap: spacing.md },
  title: { alignItems: 'center', gap: spacing.xxs },
  day: { letterSpacing: 7, fontSize: 15, lineHeight: 20 },
  hourLine: { alignSelf: 'stretch', justifyContent: 'center' },
  emblems: { position: 'absolute', left: 0, right: 0 },
  hourRow: { flexDirection: 'row', alignItems: 'baseline' },
  hour: { fontSize: 72, lineHeight: 76 },
  suffix: { fontSize: 38, lineHeight: 76, marginLeft: spacing.xxs },
  japan: { letterSpacing: 9 },
  subtitles: { gap: spacing.xxs },
  subtitle: { letterSpacing: 1.2 },
  card: { alignItems: 'stretch', gap: spacing.xs, paddingVertical: spacing.lg },
  time: { alignItems: 'center', marginTop: spacing.sm },
  liveText: { fontWeight: '500' },
  share: { marginTop: spacing.sm, alignSelf: 'center' },
  bottom: { alignItems: 'center' },
  footer: { lineHeight: 24 },
  meditation: { marginTop: spacing.md, alignSelf: 'center', minWidth: 240 },
  // L'horizon prend toute la largeur de l'écran, collé au-dessus de la barre d'onglets.
  earth: { alignSelf: 'stretch', marginHorizontal: -layout.screenPadding, marginTop: spacing.sm },
});
