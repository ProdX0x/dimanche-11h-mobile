import * as Haptics from 'expo-haptics';
import { Pressable, StyleSheet, View } from 'react-native';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { AppText, Card, OptionPicker, useScreenSize } from '@/components/ui';
import { type City, cityName, countryName, getCity } from '@/domain/cities';
import { nextSundayContact } from '@/domain/time';
import { useCityOptions } from '@/hooks/useCityOptions';
import { useFormat } from '@/i18n/useFormat';
import { useSettings } from '@/state/SettingsProvider';
import { colors, radius, spacing, touch } from '@/theme';

/**
 * Les villes que je rejoins, sous mon contact principal : plus discrètes, mais visibles.
 * Une seule liste en mémoire (réglages) : Chez moi et Réglages restent synchronisés.
 * Gestes iOS habituels : glisser vers la gauche pour retirer, « + » pour ajouter.
 */
export function FollowedCities({ homeTimeZone, now }: { homeTimeZone: string; now: number }) {
  const f = useFormat();
  const { settings, update, toggleFollowedCity } = useSettings();
  const { columns } = useScreenSize();
  const addOptions = useCityOptions(settings.followedCityIds);
  const cities = settings.followedCityIds.map(getCity).filter((c): c is City => c !== undefined);

  return (
    <View style={[styles.section, columns === 1 && styles.below]}>
      <AppText variant="heading" color="goldLight">
        {f.t('settings.countries')}
      </AppText>
      <AppText variant="callout" color="muted">
        {f.t('settings.countriesHint')}
      </AppText>

      {cities.length ? (
        <Card style={styles.list}>
          {cities.map((city, i) => {
            const start = nextSundayContact(city.timeZone, now);
            const remove = () => {
              void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              toggleFollowedCity(city.id);
            };
            return (
              <ReanimatedSwipeable
                key={city.id}
                friction={2}
                rightThreshold={touch.button}
                overshootRight={false}
                renderRightActions={(progress) => <RemoveAction progress={progress} label={f.t('common.remove')} onPress={remove} />}
              >
                <View
                  style={[styles.row, i > 0 && styles.separator]}
                  testID={`followed-city-${city.id}`}
                  accessible
                  accessibilityLabel={`${cityName(city, f.lang)}, ${f.time(start, homeTimeZone)} ${f.weekday(start, homeTimeZone)}`}
                  accessibilityActions={[{ name: 'delete', label: f.t('common.remove') }]}
                  onAccessibilityAction={(e) => e.nativeEvent.actionName === 'delete' && remove()}
                >
                  <View style={styles.city}>
                    <AppText variant="bodyStrong" numberOfLines={1}>
                      {cityName(city, f.lang)}
                    </AppText>
                    <AppText variant="caption" color="muted" numberOfLines={1}>
                      {countryName(city, f.lang)}
                    </AppText>
                  </View>
                  <View style={styles.when}>
                    <AppText variant="timeSmall" color="goldLight">
                      {f.time(start, homeTimeZone)}
                    </AppText>
                    <AppText variant="caption" color="muted">
                      {`${f.t('live.yourTime')} · ${f.weekday(start, homeTimeZone)}`}
                    </AppText>
                  </View>
                </View>
              </ReanimatedSwipeable>
            );
          })}
        </Card>
      ) : (
        <AppText variant="callout" color="muted">
          {f.t('settings.noCity')}
        </AppText>
      )}

      <OptionPicker
        title={f.t('settings.addCity')}
        placeholder={`+  ${f.t('settings.addCity')}`}
        options={addOptions}
        value={null}
        onChange={(id) => update({ followedCityIds: [...settings.followedCityIds, id], notifyCountries: true })}
        searchPlaceholder={f.t('world.search')}
        closeLabel={f.t('common.close')}
      />
      {cities.length ? (
        <AppText variant="caption" color="muted" align="center">
          {f.t('myContact.swipeHint')}
        </AppText>
      ) : null}
    </View>
  );
}

/** Bouton « Retirer » révélé par le glissement ; invisible tant que la ligne est fermée (verre). */
function RemoveAction({ progress, label, onPress }: { progress: SharedValue<number>; label: string; onPress: () => void }) {
  const style = useAnimatedStyle(() => ({ opacity: Math.min(1, progress.value * 1.5) }));
  return (
    <Animated.View style={style}>
      <Pressable accessibilityRole="button" onPress={onPress} style={styles.removeAction}>
        <AppText variant="bodyStrong" color="onGold">
          {label}
        </AppText>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  below: { marginTop: spacing.xl },
  list: { paddingVertical: spacing.xs, paddingHorizontal: 0 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: touch.button + spacing.lg,
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  separator: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.cardBorder },
  city: { flex: 1, gap: spacing.xxs },
  when: { alignItems: 'flex-end' },
  removeAction: {
    backgroundColor: colors.gold,
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    borderRadius: radius.md,
    marginVertical: spacing.xs,
    flex: 1,
  },
});
