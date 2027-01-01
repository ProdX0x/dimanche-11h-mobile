import Constants from 'expo-constants';
import { LinearGradient } from 'expo-linear-gradient';
import * as WebBrowser from 'expo-web-browser';
import { useMemo, useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, View } from 'react-native';

import { CityChip } from '@/components/CityChip';
import { AppText, Button, Card, GoldSwitch, OptionPicker, Screen, SectionHeader, SettingRow } from '@/components/ui';
import { appConfig } from '@/config';
import { getCity } from '@/domain/cities';
import { contactEvents } from '@/domain/reminders';
import { JAPAN_TIME_ZONE, nextPlanetaryContact, nextSundayContact, zonedParts } from '@/domain/time';
import { useCityOptions } from '@/hooks/useCityOptions';
import { useHome } from '@/hooks/useHome';
import { useNotificationPermission } from '@/hooks/useNotificationPermission';
import { useNow } from '@/hooks/useNow';
import { useReminderStatus } from '@/hooks/useReminderStatus';
import { LANGUAGES, LANGUAGE_NAMES, type Language } from '@/i18n/languages';
import { useFormat } from '@/i18n/useFormat';
import { sendTestReminder } from '@/services/notifications';
import { stat } from '@/services/stats';
import { ADVANCE_OPTIONS, type AdvanceMinutes, MEDITATION_OPTIONS, type MeditationMinutes } from '@/state/settings';
import { useSettings } from '@/state/SettingsProvider';
import { colors, gradients, radius, spacing } from '@/theme';

const UPCOMING_MAX = 6;
/** En dessous de 3 semaines de rappels assurés, on conseille d'ouvrir l'app chaque semaine. */
const SAFE_COVERAGE_MS = 21 * 24 * 3_600_000;
const MESSAGE_YEAR = 1973;

/** Réglages : langue, notifications, rappels et méditation. */
/** Valeur du sélecteur qui laisse le téléphone décider de la langue. */
const DEVICE_LANGUAGE = 'device';

export default function SettingsScreen() {
  const now = useNow(30_000);
  const f = useFormat();
  const home = useHome();
  const { settings, update } = useSettings();
  const permission = useNotificationPermission();
  const addOptions = useCityOptions(settings.followedCityIds);
  const reminders = useReminderStatus(permission.state === 'granted');
  const [testSent, setTestSent] = useState(false);
  const anyReminderOn = settings.notifyLocal || settings.notifyJapan || (settings.notifyCountries && settings.followedCityIds.length > 0);

  const japanStart = nextSundayContact(JAPAN_TIME_ZONE, now);
  const withDay = (t: number) => (zonedParts(t, home.timeZone).weekday !== 0 ? ` (${f.weekday(t, home.timeZone)})` : '');
  const upcoming = useMemo(
    () => contactEvents(settings, home.timeZone, now, f, 1).slice(0, UPCOMING_MAX),
    [settings, home.timeZone, now, f],
  );
  const planetaryStart = nextPlanetaryContact(now);
  const version = Constants.expoConfig?.version ?? '';

  const sendTest = async () => {
    await sendTestReminder(f.t('notifications.testTitle'), f.t('notifications.testBody'));
    setTestSent(true);
  };

  const enableNotifications = async () => {
    const result = await permission.request();
    if (result === 'granted') stat('rappels_on');
  };

  return (
    <Screen>
      <SectionHeader title={f.t('settings.title')} lead={f.t('settings.lead')} />
      <Card>
        <SettingRow
          title={f.t('settings.language')}
          control={
            <OptionPicker<Language | typeof DEVICE_LANGUAGE>
              compact
              title={f.t('settings.language')}
              options={[
                { value: DEVICE_LANGUAGE, label: f.t('settings.languageDevice') },
                ...LANGUAGES.map((l) => ({ value: l, label: LANGUAGE_NAMES[l] })),
              ]}
              value={settings.language ?? DEVICE_LANGUAGE}
              onChange={(l) => {
                update({ language: l === DEVICE_LANGUAGE ? null : l });
                stat('langue', l);
              }}
              closeLabel={f.t('common.close')}
            />
          }
        />

        <View style={styles.permission}>
          {permission.state === 'granted' ? (
            <>
              {reminders.summary && anyReminderOn ? (
                <AppText variant="callout" color={reminders.summary.count ? 'live' : 'muted'} testID="reminder-status">
                  {reminders.summary.count && reminders.summary.until
                    ? f.t('notifications.scheduled', {
                        count: reminders.summary.count,
                        date: f.longDate(reminders.summary.until, home.timeZone),
                      })
                    : f.t('notifications.noneScheduled')}
                </AppText>
              ) : null}
              {reminders.summary?.until && reminders.summary.until - now < SAFE_COVERAGE_MS ? (
                <AppText variant="callout" color="gold">
                  {f.t('notifications.keepOpening')}
                </AppText>
              ) : null}
              {Platform.OS === 'ios' ? (
                <AppText variant="callout" color="muted">
                  {f.t('notifications.urgent')}
                </AppText>
              ) : null}
              {!reminders.exactAlarms ? (
                <>
                  <AppText variant="callout" color="gold">
                    {f.t('notifications.exactAlarm')}
                  </AppText>
                  <Button variant="ghost" label={f.t('notifications.exactAlarmButton')} onPress={() => void reminders.allowExactAlarms()} />
                </>
              ) : null}
              <Button variant="ghost" label={f.t('notifications.test')} onPress={() => void sendTest()} testID="reminder-test" />
              {testSent ? (
                <AppText variant="caption" color="muted" align="center">
                  {f.t('notifications.testSent')}
                </AppText>
              ) : null}
            </>
          ) : permission.state === 'denied' ? (
            <>
              <AppText variant="callout" color="muted">
                {f.t('notifications.denied')}
              </AppText>
              <Button variant="ghost" label={f.t('notifications.openSettings')} onPress={() => void Linking.openSettings()} />
            </>
          ) : permission.state === 'undetermined' ? (
            <>
              <AppText variant="callout" color="muted">
                {f.t('notifications.intro')}
              </AppText>
              <Button label={f.t('notifications.enable')} onPress={() => void enableNotifications()} />
            </>
          ) : null}
        </View>

        <SettingRow
          title={f.t('settings.myContact')}
          hint={f.t('settings.myContactHint')}
          control={
            <GoldSwitch
              value={settings.notifyLocal}
              onValueChange={(v) => update({ notifyLocal: v })}
              accessibilityLabel={f.t('settings.myContact')}
            />
          }
        />
        <SettingRow
          title={f.t('settings.withRael')}
          hint={f.t('settings.withRaelHint', { time: f.time(japanStart, home.timeZone) }) + withDay(japanStart)}
          control={
            <GoldSwitch
              value={settings.notifyJapan}
              onValueChange={(v) => update({ notifyJapan: v })}
              accessibilityLabel={f.t('settings.withRael')}
            />
          }
        />
        {appConfig.planetaryEnabled && (
          <SettingRow
            title={f.t('settings.planetary')}
            hint={f.t('settings.planetaryHint', { time: f.time(planetaryStart, home.timeZone) }) + withDay(planetaryStart)}
            control={
              <GoldSwitch
                value={settings.notifyPlanetary}
                onValueChange={(v) => update({ notifyPlanetary: v })}
                accessibilityLabel={f.t('settings.planetary')}
              />
            }
          />
        )}
        <SettingRow
          title={f.t('settings.countries')}
          hint={f.t('settings.countriesHint')}
          control={
            <GoldSwitch
              value={settings.notifyCountries}
              onValueChange={(v) => update({ notifyCountries: v })}
              accessibilityLabel={f.t('settings.countries')}
            />
          }
        >
          <View style={styles.chips}>
            {settings.followedCityIds.length ? (
              settings.followedCityIds.map((id) => {
                const city = getCity(id);
                return city ? <CityChip key={id} city={city} /> : null;
              })
            ) : (
              <AppText variant="callout" color="muted">
                {f.t('settings.noCity')}
              </AppText>
            )}
          </View>
          <OptionPicker
            title={f.t('settings.addCity')}
            placeholder={f.t('settings.addCity')}
            options={addOptions}
            value={null}
            onChange={(id) => update({ followedCityIds: [...settings.followedCityIds, id], notifyCountries: true })}
            searchPlaceholder={f.t('world.search')}
            closeLabel={f.t('common.close')}
          />
        </SettingRow>
        <SettingRow
          title={f.t('settings.notifyMe')}
          hint={f.t('settings.notifyMeHint')}
          control={
            <OptionPicker<`${AdvanceMinutes}`>
              compact
              title={f.t('settings.notifyMe')}
              options={ADVANCE_OPTIONS.map((m) => ({ value: `${m}`, label: f.t(`settings.advance.m${m}`) }))}
              value={`${settings.advanceMinutes}`}
              onChange={(v) => update({ advanceMinutes: Number(v) as AdvanceMinutes })}
              closeLabel={f.t('common.close')}
            />
          }
        />

        <AppText variant="heading" color="goldLight" style={styles.subtitle} accessibilityRole="header">
          {f.t('meditation.title')}
        </AppText>
        <SettingRow
          title={f.t('meditation.duration')}
          hint={f.t('meditation.durationHint')}
          control={
            <OptionPicker<`${MeditationMinutes}`>
              compact
              title={f.t('meditation.duration')}
              options={MEDITATION_OPTIONS.map((m) => ({ value: `${m}`, label: f.t('meditation.minutes', { count: m }) }))}
              value={`${settings.meditationMinutes}`}
              onChange={(v) => update({ meditationMinutes: Number(v) as MeditationMinutes })}
              closeLabel={f.t('common.close')}
            />
          }
        />
        <SettingRow
          title={f.t('meditation.keepAwake')}
          hint={f.t('meditation.keepAwakeHint')}
          control={
            <GoldSwitch
              value={settings.meditationKeepAwake}
              onValueChange={(v) => update({ meditationKeepAwake: v })}
              accessibilityLabel={f.t('meditation.keepAwake')}
            />
          }
        />

        <AppText variant="heading" color="goldLight" style={styles.subtitle} accessibilityRole="header">
          {f.t('settings.upcomingReminders')}
        </AppText>
        {upcoming.length ? (
          upcoming.map((e) => (
            <View key={e.key} style={styles.upcoming}>
              <View style={styles.upcomingText}>
                <AppText variant="bodyStrong">{e.title}</AppText>
                <AppText variant="caption" color="muted">
                  {f.longDate(e.start, home.timeZone)}
                  {f.relative(e.start, home.timeZone) ? ` · ${f.relative(e.start, home.timeZone)}` : ''}
                </AppText>
              </View>
              <AppText variant="time" color="goldLight">
                {f.time(e.start, home.timeZone)}
              </AppText>
            </View>
          ))
        ) : (
          <AppText variant="callout" color="muted">
            {f.t('settings.noReminder')}
          </AppText>
        )}
      </Card>

      <View style={styles.anniversary}>
        <LinearGradient colors={gradients.anniversary} style={[StyleSheet.absoluteFill, styles.anniversaryFill]} />
        <AppText variant="bodyStrong" color="gold" align="center">
          {f.t('home.anniversaryTitle')}
        </AppText>
        <AppText variant="callout" align="center">
          {f.t('home.anniversaryText', { years: zonedParts(now, home.timeZone).year - MESSAGE_YEAR })}
        </AppText>
      </View>

      <Pressable accessibilityRole="link" onPress={() => void WebBrowser.openBrowserAsync(appConfig.messageUrl)} style={styles.link}>
        <AppText variant="callout" color="gold" style={styles.linkText}>
          {f.t('home.discoverMessage')}
        </AppText>
      </Pressable>
      <AppText variant="caption" color="muted" align="center">
        {f.t('common.version', { version })}
      </AppText>
      <AppText variant="micro" color="muted" align="center" style={styles.credits}>
        {f.t('wave.credits')}
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  permission: { gap: spacing.md, paddingVertical: spacing.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs + spacing.xxs },
  subtitle: { marginTop: spacing.xl, marginBottom: spacing.xs },
  upcoming: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm },
  upcomingText: { flex: 1, gap: spacing.xxs },
  anniversary: {
    marginTop: spacing.xxl,
    paddingVertical: spacing.md + spacing.xxs,
    paddingHorizontal: spacing.lg + spacing.xxs,
    borderRadius: radius.card - 4,
    borderWidth: 1,
    borderColor: colors.goldGlow,
    gap: spacing.xs,
    overflow: 'hidden',
  },
  anniversaryFill: { borderRadius: radius.card - 4 },
  credits: { marginTop: spacing.sm },
  link: { alignSelf: 'center', marginVertical: spacing.xl, paddingVertical: spacing.sm },
  linkText: { letterSpacing: 1, textDecorationLine: 'underline', textDecorationColor: colors.goldGlow },
});
