import { useMemo } from 'react';
import { FlatList, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui';
import { cityName, countryName } from '@/domain/cities';
import type { ContactWave } from '@/domain/contacts';
import { JAPAN_TIME_ZONE } from '@/domain/time';
import { useFormat } from '@/i18n/useFormat';
import { colors, layout, radius, spacing } from '@/theme';

const IOS = Platform.OS === 'ios';

export interface WaveCitiesSheetProps {
  /** Le moment de contact montré, ou null quand la feuille est fermée. */
  contact: ContactWave | null;
  homeTimeZone: string;
  onClose: () => void;
}

/** Feuille avec toutes les villes qui vivent le même dimanche 11h, et leur pays. */
export function WaveCitiesSheet({ contact, homeTimeZone, onClose }: WaveCitiesSheetProps) {
  const f = useFormat();
  const insets = useSafeAreaInsets();
  const rows = useMemo(
    () =>
      (contact?.cities ?? [])
        .map((c) => ({ id: c.id, city: cityName(c, f.lang), country: countryName(c, f.lang) }))
        .sort((a, b) => a.country.localeCompare(b.country, f.locale) || a.city.localeCompare(b.city, f.locale)),
    [contact, f.lang, f.locale],
  );
  return (
    <Modal
      visible={contact !== null}
      animationType="slide"
      onRequestClose={onClose}
      {...(IOS
        ? { presentationStyle: 'pageSheet' as const }
        : { transparent: true, statusBarTranslucent: true, navigationBarTranslucent: true })}
    >
      {IOS ? null : <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel={f.t('common.close')} />}
      <View style={[IOS ? styles.pageSheet : styles.sheet, { paddingBottom: IOS ? 0 : insets.bottom }]}>
        <View style={styles.head}>
          <AppText variant="heading" color="goldLight" style={styles.title} accessibilityRole="header">
            {f.t('wave.listTitle')}
          </AppText>
          <Pressable accessibilityRole="button" onPress={onClose} hitSlop={spacing.md}>
            <AppText variant="bodyStrong" color="goldLight">
              {f.t('common.close')}
            </AppText>
          </Pressable>
        </View>
        {contact ? (
          <AppText variant="callout" color="muted" style={styles.summary}>
            {[
              f.t('wave.cities', { count: contact.cities.length }),
              `${f.t('wave.yourTime')} ${f.dayTime(contact.start, homeTimeZone)}`,
              `${f.t('wave.japan')} ${f.dayTime(contact.start, JAPAN_TIME_ZONE)}`,
            ].join(' · ')}
          </AppText>
        ) : null}
        <FlatList
          data={rows}
          keyExtractor={(r) => r.id}
          contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xl }}
          renderItem={({ item }) => (
            <View style={styles.row} accessible accessibilityLabel={`${item.city}, ${item.country}`}>
              <AppText variant="body" style={styles.city}>
                {item.city}
              </AppText>
              <AppText variant="callout" color="muted" align="right" style={styles.country}>
                {item.country}
              </AppText>
            </View>
          )}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: colors.overlay },
  sheet: {
    maxHeight: '75%',
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignSelf: 'center',
    backgroundColor: colors.backgroundRaised,
    borderTopLeftRadius: radius.card,
    borderTopRightRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    paddingTop: spacing.lg,
  },
  pageSheet: { flex: 1, backgroundColor: colors.backgroundRaised, paddingTop: spacing.xl },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.xl, marginBottom: spacing.xs },
  title: { flex: 1 },
  summary: { paddingHorizontal: spacing.xl, marginBottom: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.md,
    marginHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: colors.divider,
  },
  city: { flexShrink: 1 },
  country: { flex: 1 },
});
