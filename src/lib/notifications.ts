import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { PlannedReminder } from './waterReminders';

/** Local notifications are not available in the web build. */
export const notificationsSupported = Platform.OS !== 'web';

const CHANNEL_ID = 'reminders';

if (notificationsSupported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

/** Asks for notification permission if needed. Resolves true when allowed. */
export async function ensureNotificationPermission(): Promise<boolean> {
  if (!notificationsSupported) return false;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Reminders',
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

/**
 * Android only: whether the app may schedule exact-time alarms ("Alarms & reminders").
 * Without it, Android delivers scheduled notifications at an approximate time and
 * may hold them back while the phone is asleep. Android 14+ denies it by default.
 * Always true on iOS, on web (no notifications) and below Android 12.
 */
export async function canScheduleExactAlarms(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  try {
    return (await Notifications.getExactAlarmPermissionsAsync()).granted;
  } catch {
    return true; // Not available (for example in Expo Go): nothing the user can do.
  }
}

/** Opens the "Alarms & reminders" settings screen. Resolves true once allowed. */
export async function requestExactAlarms(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  try {
    return (await Notifications.requestExactAlarmPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

/**
 * Listeners told to schedule their notifications again, for example after
 * exact alarms are allowed: notifications scheduled before that stay approximate.
 */
const rescheduleListeners = new Set<() => void>();

export function onRescheduleNotifications(listener: () => void) {
  rescheduleListeners.add(listener);
  return () => {
    rescheduleListeners.delete(listener);
  };
}

export function rescheduleAllNotifications() {
  rescheduleListeners.forEach((listener) => listener());
}

/** Schedules a one-off notification at `date`, replacing any with the same id. */
export async function scheduleAt(id: string, date: number, title: string, body: string) {
  if (!notificationsSupported) return;
  await cancelNotification(id);
  if (date <= Date.now()) return;
  if (!(await ensureNotificationPermission())) return;
  await Notifications.scheduleNotificationAsync({
    identifier: id,
    content: { title, body },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date,
      channelId: CHANNEL_ID,
    },
  });
}

export async function cancelNotification(id: string) {
  if (!notificationsSupported) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
  } catch {
    // Nothing scheduled under that id.
  }
}

const WATER_PREFIX = 'water-';

export async function cancelWaterReminders() {
  if (!notificationsSupported) return;
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((n) => n.identifier.startsWith(WATER_PREFIX))
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
}

/** Returns the reminder times (minutes after midnight) between start and end hour. */
export function waterReminderSlots(intervalMin: number, startHour: number, endHour: number): number[] {
  const slots: number[] = [];
  for (let m = startHour * 60; m <= endHour * 60; m += intervalMin) slots.push(m);
  return slots;
}

function waterReminderContent({ fasting, mlToGo }: PlannedReminder) {
  const toGo = mlToGo != null && mlToGo > 0 ? ` ${mlToGo.toLocaleString()} ml to go today.` : '';
  return fasting
    ? { title: 'Hydrate while you fast 💧', body: `Water helps with hunger during a fast.${toGo}` }
    : { title: 'Time to hydrate 💧', body: toGo ? `Drink a cup of water.${toGo}` : 'Drink a cup of water and log it to stay on track.' };
}

// Water reminders are rescheduled often (every log changes them), so runs are queued
// one after another: two runs at once could cancel each other's notifications.
let waterQueue: Promise<void> = Promise.resolve();

/**
 * Replaces all water reminders with one-off notifications at the planned times
 * (see planWaterReminders). An empty plan cancels them.
 */
export function scheduleWaterReminders(plan: PlannedReminder[]): Promise<void> {
  if (!notificationsSupported) return Promise.resolve();
  waterQueue = waterQueue
    .catch(() => {})
    .then(async () => {
      await cancelWaterReminders();
      for (const reminder of plan) {
        if (reminder.at <= Date.now()) continue;
        await Notifications.scheduleNotificationAsync({
          identifier: `${WATER_PREFIX}${reminder.at}`,
          content: waterReminderContent(reminder),
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: reminder.at,
            channelId: CHANNEL_ID,
          },
        });
      }
    });
  return waterQueue;
}
