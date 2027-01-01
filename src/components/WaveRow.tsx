import { StyleSheet, View } from 'react-native';

import type { ContactWave } from '@/domain/contacts';
import { isLive, minutesLeft, zonedParts } from '@/domain/time';
import { useFormat } from '@/i18n/useFormat';
import { spacing } from '@/theme';
import { CityChip } from './CityChip';
import { AppText, Card, GoldText, useScreenSize } from './ui';

export interface WaveRowProps {
  wave: ContactWave;
  now: number;
  /** Fuseau interne de l'utilisateur, pour afficher l'heure chez lui. */
  homeTimeZone: string;
  /** « tour » = « chez toi · date courte » + la veille/le lendemain ; « direct » = « chez toi · jour ». La grande heure dorée est toujours l'heure chez toi. */
  layout: 'tour' | 'direct';
  /** Texte quand le contact est en cours. */
  liveLabel?: string;
}

const TIME_COLUMN = 96;

/** Une ligne « heure chez moi » + les villes en contact à ce moment-là. */
export function WaveRow({ wave, now, homeTimeZone, layout, liveLabel }: WaveRowProps) {
  const f = useFormat();
  const { scale } = useScreenSize();
  const live = isLive(wave.start, now);
  const relative = f.relative(wave.start, homeTimeZone);
  const weekday = f.weekday(wave.start, homeTimeZone);
  const sunday = zonedParts(wave.start, homeTimeZone).weekday === 0;

  return (
    <Card variant={live ? 'live' : 'default'} style={styles.row}>
      <View style={[styles.timeCol, { width: TIME_COLUMN * scale }]}>
        {/* Une heure ne se coupe jamais en deux (« 11h » / « 00 ») : elle rapetisse si la colonne
            est trop étroite (texte agrandi dans les réglages du téléphone, format « 12:00 »). */}
        <GoldText variant="time" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
          {f.time(wave.start, homeTimeZone)}
        </GoldText>
        <AppText variant="caption" color="muted">
          {f.t('live.yourTime')}
        </AppText>
        {layout === 'tour' || !sunday ? (
          <AppText variant="caption" color="muted">
            {layout === 'tour' ? f.shortDate(wave.start, homeTimeZone) : weekday}
          </AppText>
        ) : null}
        {layout === 'tour' && relative ? (
          <AppText variant="caption" color="gold">
            {relative}
          </AppText>
        ) : null}
      </View>
      <View style={styles.citiesCol}>
        <AppText variant="callout" color={live ? 'live' : 'muted'}>
          {live ? (liveLabel ?? f.t('live.remaining', { minutes: minutesLeft(wave.start, now) })) : f.countdown(wave.start - now)}
        </AppText>
        <View style={styles.chips}>
          {wave.cities.map((c) => (
            <CityChip key={c.id} city={c} />
          ))}
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexGrow: 1, flexDirection: 'row', gap: spacing.md + spacing.xxs, paddingVertical: spacing.md, paddingHorizontal: spacing.lg },
  timeCol: { gap: spacing.xxs },
  citiesCol: { flex: 1, gap: spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs + spacing.xxs },
});
