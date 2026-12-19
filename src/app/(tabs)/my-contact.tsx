import { StyleSheet, View } from 'react-native';

import { FollowedCities } from '@/components/FollowedCities';
import { AppText, Card, GoldText, OptionPicker, Screen, SectionHeader } from '@/components/ui';
import { JAPAN_TIME_ZONE, isLive, nextSundayContact } from '@/domain/time';
import { useCityOptions } from '@/hooks/useCityOptions';
import { useHome } from '@/hooks/useHome';
import { useNow } from '@/hooks/useNow';
import { useFormat } from '@/i18n/useFormat';
import { stat } from '@/services/stats';
import { useSettings } from '@/state/SettingsProvider';
import { spacing } from '@/theme';

const AUTO = '__auto__';

/** Chez moi : mon dimanche 11h00 et l'heure qu'il sera alors au Japon. */
export default function MyContactScreen() {
  const now = useNow();
  const f = useFormat();
  const home = useHome();
  const { settings, update } = useSettings();
  const cityOptions = useCityOptions();

  const start = nextSundayContact(home.timeZone, now);
  const live = isLive(start, now);
  const autoLabel = home.autoCity ? f.t('myContact.automaticCity', { city: home.autoCity.names[f.lang] }) : f.t('myContact.automatic');

  return (
    <Screen>
      <SectionHeader title={f.t('myContact.title')} lead={f.t('myContact.lead')} />
      <Card style={styles.card}>
        {/* Même composition que la carte de l'accueil : heure au centre, date, compte à rebours. */}
        <View style={styles.top}>
          <GoldText variant="display">{f.clock(11, 0)}</GoldText>
          <AppText variant="heading" align="center">
            {f.longDate(start, home.timeZone) + (home.name ? ` · ${home.name}` : '')}
          </AppText>
          <AppText variant="body" color={live ? 'live' : 'ink'} align="center">
            {live ? f.t('myContact.itsTime') : f.countdown(start - now)}
          </AppText>
        </View>
        <AppText variant="callout" color="muted" align="center">
          {f.t('myContact.japanAtThatMoment', { time: f.time(start, JAPAN_TIME_ZONE), date: f.weekday(start, JAPAN_TIME_ZONE) })}
        </AppText>
        <View style={styles.city}>
          <AppText variant="callout" color="muted">
            {f.t('myContact.myCity')}
          </AppText>
          <OptionPicker
            title={f.t('myContact.myCity')}
            options={[{ value: AUTO, label: autoLabel }, ...cityOptions]}
            value={settings.homeCityId ?? AUTO}
            onChange={(v) => {
              update({ homeCityId: v === AUTO ? null : v });
              stat('ville', v === AUTO ? 'auto' : v);
            }}
            searchPlaceholder={f.t('world.search')}
            closeLabel={f.t('common.close')}
          />
        </View>
      </Card>
      <FollowedCities homeTimeZone={home.timeZone} now={now} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md, paddingVertical: spacing.xl },
  top: { alignItems: 'center', gap: spacing.xs },
  city: { gap: spacing.sm, marginTop: spacing.xs },
});
