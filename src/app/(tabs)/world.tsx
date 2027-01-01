import { useMemo, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { WaveRow } from '@/components/WaveRow';
import { AppText, Card, Columns, Screen, SectionHeader, SegmentedControl, useScreenSize } from '@/components/ui';
import { ALL_CITIES, type City, cityName, countryName, isJapan, matchesSearch } from '@/domain/cities';
import { contactWaves, liveWaves, upcomingWaves } from '@/domain/contacts';
import { JAPAN_TIME_ZONE, nextSundayContact, relativeDay, zonedParts } from '@/domain/time';
import { useHome } from '@/hooks/useHome';
import { useNow } from '@/hooks/useNow';
import { useFormat } from '@/i18n/useFormat';
import { colors, layout, radius, spacing, touch, typography } from '@/theme';

type WorldView = 'wave' | 'japan';
const NOW_LIST_MAX = 4;
const NEXT_LIST_MAX = 3;

/** Le monde : où sera-t-il dimanche 11h, pour rejoindre le contact local d'un autre pays. */
export default function WorldScreen() {
  const now = useNow();
  const f = useFormat();
  const home = useHome();
  const { scale } = useScreenSize();
  const [view, setView] = useState<WorldView>('wave');
  const [query, setQuery] = useState('');

  const minute = Math.floor(now / 60_000);
  const waves = useMemo(() => contactWaves(ALL_CITIES, minute * 60_000), [minute]);
  const filter = (c: City) => (query.trim() ? matchesSearch(c, query.trim()) : c.hasMembers);

  // Bandeau « en ce moment » / « prochain dimanche 11h » (villes visibles seulement)
  const visibleWaves = waves.map((w) => ({ ...w, cities: w.cities.filter((c) => c.hasMembers) })).filter((w) => w.cities.length);
  const current = liveWaves(visibleWaves, now).flatMap((w) => w.cities);
  const next = upcomingWaves(visibleWaves, now)[0];
  const names = (cs: City[], max: number) =>
    cs
      .slice(0, max)
      .map((c) => cityName(c, f.lang))
      .join(', ');
  const headline = current.length
    ? f.t('world.nowLive', {
        cities:
          names(current, NOW_LIST_MAX) +
          (current.length > NOW_LIST_MAX ? f.t('world.andOthers', { count: current.length - NOW_LIST_MAX }) : ''),
      })
    : next
      ? f.t('world.nowNext', { cities: names(next.cities, NEXT_LIST_MAX), countdown: f.countdown(next.start - now) })
      : '';

  return (
    <Screen wide>
      <View style={[styles.controls, { maxWidth: layout.maxContentWidth * scale }]}>
        <SectionHeader title={f.t('world.title')} lead={f.t('world.lead')} />
        {headline ? (
          <AppText variant="body" color="goldLight" align="center" style={styles.headline}>
            {headline}
          </AppText>
        ) : null}
        <SegmentedControl
          options={[
            { value: 'wave', label: f.t('world.tabWave') },
            { value: 'japan', label: f.t('world.tabJapan') },
          ]}
          value={view}
          onChange={setView}
        />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={f.t('world.search')}
          placeholderTextColor={colors.muted}
          autoCorrect={false}
          clearButtonMode="while-editing"
          returnKeyType="search"
          accessibilityLabel={f.t('world.search')}
          testID="world-search"
          style={[styles.search, { fontSize: typography.body.fontSize * scale, lineHeight: typography.body.lineHeight * scale }]}
        />
        <AppText variant="caption" color="muted" style={styles.legend}>
          {view === 'wave'
            ? home.name
              ? f.t('world.legendWaveCity', { city: home.name })
              : f.t('world.legendWave')
            : f.t('world.legendJapan')}
        </AppText>
      </View>
      <Columns>{view === 'wave' ? renderWaveList() : renderJapanList()}</Columns>
    </Screen>
  );

  function renderWaveList() {
    const rows = waves.map((w) => ({ ...w, cities: w.cities.filter(filter) })).filter((w) => w.cities.length);
    if (!rows.length) return renderEmpty();
    return rows.map((w) => (
      <WaveRow key={w.start} wave={w} now={now} homeTimeZone={home.timeZone} layout="tour" liveLabel={f.t('world.ongoing')} />
    ));
  }

  function renderJapanList() {
    const start = nextSundayContact(JAPAN_TIME_ZONE, now);
    const rows = ALL_CITIES.filter(filter)
      .map((c) => {
        const p = zonedParts(start, c.timeZone);
        return { c, p, key: relativeDay(p.weekday) * 1440 + p.hour * 60 + p.minute };
      })
      .sort((a, b) => a.key - b.key || cityName(a.c, f.lang).localeCompare(cityName(b.c, f.lang), f.locale));
    if (!rows.length) return renderEmpty();
    return rows.map(({ c, p }) => {
      const rel = relativeDay(p.weekday);
      return (
        <Card key={c.id} variant={isJapan(c) ? 'rael' : 'default'} style={styles.cityRow}>
          <View style={styles.cityText}>
            <AppText variant="callout" uppercase style={styles.cityName}>
              {cityName(c, f.lang)}
            </AppText>
            <AppText variant="caption" color="muted">
              {countryName(c, f.lang)}
            </AppText>
            {rel ? (
              <AppText variant="caption" color="gold">
                {rel === -1 ? f.t('time.dayBefore') : f.t('time.dayAfter')}
              </AppText>
            ) : null}
          </View>
          {/* Heure de la ville (pas la tienne) : en blanc, l'or est réservé à l'heure chez toi. */}
          <AppText variant="timeSmall">{f.clock(p.hour, p.minute)}</AppText>
        </Card>
      );
    });
  }

  function renderEmpty() {
    return (
      <AppText variant="callout" color="muted" align="center">
        {f.t('world.empty')}
      </AppText>
    );
  }
}

const styles = StyleSheet.create({
  headline: { marginBottom: spacing.lg },
  search: {
    ...typography.body,
    color: colors.ink,
    marginTop: spacing.md,
    minHeight: touch.min,
    paddingHorizontal: spacing.md + spacing.xxs,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.field,
  },
  legend: { marginTop: spacing.md, marginBottom: spacing.sm },
  // Sur grand écran, la recherche reste à portée ; seule la liste prend la largeur.
  controls: { width: '100%', alignSelf: 'center' },
  cityRow: { flexGrow: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
  cityText: { flex: 1, gap: spacing.xxs },
  cityName: { letterSpacing: 1.5 },
});
