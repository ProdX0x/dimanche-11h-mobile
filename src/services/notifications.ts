import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import type { Reminder } from '@/domain/reminders';
import { colors } from '@/theme';

const ANDROID_CHANNEL = 'contact';

/**
 * Silence pendant la méditation : jusqu'à cet instant, aucun rappel ne s'affiche ni ne sonne
 * (remarque d'une testeuse, 27/12/2026 : un rappel de ville suivie l'a dérangée en pleine méditation).
 * 0 = pas de méditation en cours.
 */
let quietUntil = 0;
const isQuiet = () => quietUntil > Date.now();

type QuietListener = () => void;
const quietEndListeners = new Set<QuietListener>();

/** Le planificateur reprogramme les rappels dès la sortie de méditation. */
export function onQuietEnd(listener: QuietListener): () => void {
  quietEndListeners.add(listener);
  return () => quietEndListeners.delete(listener);
}

/**
 * Début de méditation : coupe tous les rappels prévus jusqu'à `until` (aussi app en arrière-plan
 * ou écran verrouillé, en les retirant du téléphone), et masque ceux qui arriveraient quand même.
 */
export async function startMeditationQuiet(until: number): Promise<void> {
  quietUntil = until;
  const all = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    all
      .filter((n) => {
        const d = n.content.data as Partial<ReminderData> | undefined;
        return d?.kind === 'contact' && typeof d.at === 'number' && d.at <= until;
      })
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
}

/** Fin de méditation : les rappels suivants sont reprogrammés (ceux de la méditation sont passés). */
export function endMeditationQuiet(): void {
  if (!quietUntil) return;
  quietUntil = 0;
  quietEndListeners.forEach((l) => l());
}

/** Affiche les notifications même quand l'app est ouverte, sauf pendant une méditation. */
Notifications.setNotificationHandler({
  handleNotification: async () => {
    const show = !isQuiet();
    return { shouldShowBanner: show, shouldShowList: show, shouldPlaySound: show, shouldSetBadge: false };
  },
});

export type PermissionState = 'granted' | 'denied' | 'undetermined';

export async function getPermission(): Promise<PermissionState> {
  const { status } = await Notifications.getPermissionsAsync();
  return status === 'granted' ? 'granted' : status === 'denied' ? 'denied' : 'undetermined';
}

export async function requestPermission(): Promise<PermissionState> {
  await ensureAndroidChannel();
  const { status } = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowSound: true, allowBadge: false },
  });
  return status === 'granted' ? 'granted' : status === 'denied' ? 'denied' : 'undetermined';
}

async function ensureAndroidChannel(name = 'Love Contact'): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL, {
    name,
    importance: AndroidImportance.HIGH,
    vibrationPattern: [0, 120, 80, 120],
    lightColor: colors.gold,
  });
}

/** Données gardées dans chaque rappel programmé, pour relire l'état réel du téléphone. */
interface ReminderData extends Record<string, unknown> {
  kind: 'contact' | 'test';
  at: number;
}

/** Ce qui est réellement programmé dans le téléphone. */
export interface ScheduledSummary {
  count: number;
  until: number | null;
}

type Listener = (summary: ScheduledSummary) => void;
const listeners = new Set<Listener>();

/** Prévient l'écran Réglages dès que la programmation change. */
export function onScheduledChange(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Relit dans le téléphone les rappels programmés (pas un calcul : l'état réel). */
export async function getScheduledSummary(): Promise<ScheduledSummary> {
  const all = await Notifications.getAllScheduledNotificationsAsync();
  const times = all
    .map((n) => n.content.data as Partial<ReminderData> | undefined)
    .filter((d): d is ReminderData => d?.kind === 'contact' && typeof d.at === 'number')
    .map((d) => d.at);
  return { count: times.length, until: times.length ? Math.max(...times) : null };
}

/**
 * Remplace toutes les notifications programmées par celles-ci.
 * Tout est local au téléphone : aucun serveur, et elles arrivent même app fermée.
 * iPhone : niveau « urgent » (Time Sensitive), qui passe les modes Sommeil et Concentration.
 * Android : mode réveil (alarme exacte jamais retardée) pour les rappels de nuit.
 */
export async function scheduleReminders(reminders: Reminder[]): Promise<void> {
  await ensureAndroidChannel();
  await Notifications.cancelAllScheduledNotificationsAsync();
  // Pendant une méditation, on ne remet pas les rappels qu'elle a retirés.
  for (const r of reminders.filter((x) => !isQuiet() || x.at > quietUntil)) {
    const data: ReminderData = { kind: 'contact', at: r.at };
    await Notifications.scheduleNotificationAsync({
      identifier: r.id,
      content: { title: r.title, body: r.body, sound: 'default', interruptionLevel: 'timeSensitive', data },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(r.at),
        channelId: ANDROID_CHANNEL,
        delivery: r.night ? 'alarmClock' : 'bestEffort',
      },
    });
  }
  const summary = await getScheduledSummary();
  listeners.forEach((l) => l(summary));
}

export async function cancelReminders(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}

const TEST_DELAY_S = 5;

/** Un rappel d'essai dans 5 secondes : la seule preuve que le téléphone affiche bien les rappels. */
export async function sendTestReminder(title: string, body: string): Promise<void> {
  await ensureAndroidChannel();
  const data: ReminderData = { kind: 'test', at: Date.now() + TEST_DELAY_S * 1000 };
  await Notifications.scheduleNotificationAsync({
    content: { title, body, sound: 'default', interruptionLevel: 'timeSensitive', data },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: TEST_DELAY_S, channelId: ANDROID_CHANNEL },
  });
}

/** Android 12+ : les rappels à l'heure exacte demandent l'autorisation « Alarmes et rappels ». */
export async function getExactAlarms(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  return (await Notifications.getExactAlarmPermissionsAsync()).granted;
}

export async function requestExactAlarms(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  return (await Notifications.requestExactAlarmPermissionsAsync()).granted;
}
