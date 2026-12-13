import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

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

/** Repeating daily reminders at each slot inside the active window. */
export async function scheduleWaterReminders(intervalMin: number, startHour: number, endHour: number) {
  if (!notificationsSupported) return;
  await cancelWaterReminders();
  for (const slot of waterReminderSlots(intervalMin, startHour, endHour)) {
    await Notifications.scheduleNotificationAsync({
      identifier: `${WATER_PREFIX}${slot}`,
      content: {
        title: 'Time to hydrate 💧',
        body: 'Drink a cup of water and log it to stay on track.',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: Math.floor(slot / 60) % 24,
        minute: slot % 60,
        channelId: CHANNEL_ID,
      },
    });
  }
}
