/** Local notifications for planned workouts. */
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import { SPORTS, type Plan } from './game';

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldPlaySound: true, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }),
  });
}

const CHANNEL = 'workouts';

async function ready(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL, { name: 'Workout reminders', importance: AndroidImportance.HIGH });
    }
    const cur = await Notifications.getPermissionsAsync();
    if (cur.granted) return true;
    return (await Notifications.requestPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

/** Schedules a reminder 10 minutes before the plan (or at its time if that is sooner). Returns its id. */
export async function scheduleReminder(plan: Plan): Promise<string | undefined> {
  const when = Math.max(plan.at - 10 * 60_000, Date.now() + 5_000);
  if (plan.at <= Date.now() || !(await ready())) return undefined;
  try {
    return await Notifications.scheduleNotificationAsync({
      content: { title: `${SPORTS[plan.sport].label} in 10 minutes`, body: plan.title, data: { planId: plan.id } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(when), channelId: CHANNEL },
    });
  } catch {
    return undefined;
  }
}

export async function cancelReminder(id?: string) {
  if (!id || Platform.OS === 'web') return;
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
  } catch {}
}
