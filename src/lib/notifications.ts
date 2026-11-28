import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';
import { addDays, atTime, dayKey, minutesToTime, timeToMinutes } from './date';
import { habitsForDay, ROUTINE_META, ROUTINES, useStore } from './store';

const CHANNEL = 'reminders';
const DAYS_AHEAD = 7;
const supported = Platform.OS !== 'web';

type Kind = 'routine' | 'nudge' | 'reflect' | 'timer';

export async function initNotifications(): Promise<boolean> {
  if (!supported) return false;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Reminders',
      importance: AndroidImportance.HIGH,
      vibrationPattern: [0, 200, 120, 200],
      lightColor: '#FF8A5B',
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

async function scheduleAt(date: Date, title: string, body: string, kind: Kind) {
  if (date.getTime() <= Date.now() + 5_000) return undefined;
  return Notifications.scheduleNotificationAsync({
    content: { title, body, data: { kind }, sound: true },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: CHANNEL },
  });
}

let pending: ReturnType<typeof setTimeout> | null = null;

/** Debounced: call freely whenever habits/completions/settings change. */
export function requestReschedule() {
  if (!supported) return;
  if (pending) clearTimeout(pending);
  pending = setTimeout(() => {
    pending = null;
    rescheduleReminders().catch((e) => console.warn('reschedule failed', e));
  }, 800);
}

/**
 * Rebuilds the next 7 days of one-off reminders. Using one-off (not repeating)
 * notifications lets us skip a nudge once you've already finished a routine,
 * and skip the reflection reminder once you've reflected.
 */
export async function rescheduleReminders() {
  if (!supported) return;
  const { habits, completions, settings, reflections } = useStore.getState();

  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((n) => (n.content.data as { kind?: Kind } | undefined)?.kind !== 'timer')
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );

  const today = new Date();
  for (let i = 0; i < DAYS_AHEAD; i++) {
    const day = addDays(today, i);
    const key = dayKey(day);
    const doneIds = completions[key] ?? [];

    for (const r of ROUTINES) {
      const list = habitsForDay(habits, day).filter((h) => h.routine === r && h.remind !== false);
      if (!list.length) continue;
      const remaining = list.filter((h) => !doneIds.includes(h.id));
      if (!remaining.length) continue;
      const first = remaining[0];
      const { label, emoji } = ROUTINE_META[r];
      const time = settings.routineTimes[r];

      if (settings.routineReminders) {
        await scheduleAt(
          atTime(day, time),
          `${emoji} ${label} routine`,
          `${list.length} small habit${list.length > 1 ? 's' : ''}. Start with: ${first.name}`,
          'routine',
        );
      }
      if (settings.nudges) {
        const nudgeTime = minutesToTime(timeToMinutes(time) + settings.nudgeAfterMinutes);
        await scheduleAt(
          atTime(day, nudgeTime),
          `Still waiting on your ${label.toLowerCase()} routine`,
          `No pressure. Just do one: ${first.name}. Two minutes counts.`,
          'nudge',
        );
      }
    }

    if (settings.reflectionReminder && !reflections[key]) {
      await scheduleAt(
        atTime(day, settings.reflectionTime),
        '📝 1-minute check-in',
        'How did today go? Pick tomorrow’s one thing.',
        'reflect',
      );
    }
  }
}

export async function scheduleTimerEnd(endsAt: number, label: string, kind: 'focus' | 'break') {
  if (!supported) return undefined;
  return scheduleAt(
    new Date(endsAt),
    kind === 'focus' ? '⏰ Focus session done' : '☕ Break’s over',
    kind === 'focus' ? `Nice work on “${label}”. Keep going or take a break?` : 'Ready for another round?',
    'timer',
  );
}

export async function cancelNotification(id?: string) {
  if (!supported || !id) return;
  await Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
}

export async function sendTestNotification() {
  if (!supported) return;
  await Notifications.scheduleNotificationAsync({
    content: { title: '👋 Momentum', body: 'Notifications are working.', data: { kind: 'timer' } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 2, channelId: CHANNEL },
  });
}

export async function notificationsGranted(): Promise<boolean> {
  if (!supported) return false;
  const p = await Notifications.getPermissionsAsync();
  return p.granted;
}
