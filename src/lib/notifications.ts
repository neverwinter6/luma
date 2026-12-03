import { Platform } from 'react-native';
import type { CalendarEvent, Task } from '../types';
import { dateAtTime, formatTime, toDateKey } from './dates';

let nativeModule: any = null;
let handlerConfigured = false;
let webTimers: ReturnType<typeof setTimeout>[] = [];

function getNative() {
  if (Platform.OS === 'web') return null;
  if (!nativeModule) {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    nativeModule = require('expo-notifications');
  }
  if (!handlerConfigured) {
    handlerConfigured = true;
    nativeModule.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
  }
  return nativeModule;
}

async function ensureWebWorker(): Promise<ServiceWorkerRegistration | null> {
  if (Platform.OS !== 'web' || typeof navigator === 'undefined') return null;
  if (!('serviceWorker' in navigator)) return null;
  try {
    await navigator.serviceWorker.register('/sw.js');
    return await navigator.serviceWorker.ready;
  } catch {
    return null;
  }
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') {
    if (typeof Notification === 'undefined') return false;
    if (Notification.permission === 'granted') return true;
    if (Notification.permission === 'denied') return false;
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') return false;
    await ensureWebWorker();
    return true;
  }

  const Notifications = getNative();
  if (!Notifications) return false;
  const current = await Notifications.getPermissionsAsync();
  let status = current.status;
  if (status !== 'granted') {
    const requested = await Notifications.requestPermissionsAsync();
    status = requested.status;
  }
  if (status !== 'granted') return false;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('luma-reminders', {
      name: 'Luma reminders',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 220, 120, 220],
      lightColor: '#B8F65D',
    });
  }
  return true;
}

async function showWebNotification(title: string, body: string) {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
  const registration = await ensureWebWorker();
  if (registration) {
    await registration.showNotification(title, {
      body,
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      tag: `luma-${Date.now()}`,
    });
    return;
  }
  new Notification(title, { body, icon: '/icon-192.png' });
}

export async function sendTestNotification(): Promise<boolean> {
  const granted = await requestNotificationPermission();
  if (!granted) return false;
  if (Platform.OS === 'web') {
    await showWebNotification('Luma reminders are on', 'Your next task is on the radar.');
    return true;
  }
  const Notifications = getNative();
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Luma reminders are on',
      body: 'Your next task is on the radar.',
      sound: true,
    },
    trigger: null,
  });
  return true;
}

export async function cancelReminders(): Promise<void> {
  if (Platform.OS === 'web') {
    webTimers.forEach((timer) => clearTimeout(timer));
    webTimers = [];
    return;
  }
  const Notifications = getNative();
  if (Notifications) await Notifications.cancelAllScheduledNotificationsAsync();
}

type Reminder = {
  id: string;
  title: string;
  body: string;
  at: Date;
};

function buildReminders(tasks: Task[], events: CalendarEvent[], now: Date): Reminder[] {
  const reminders: Reminder[] = [];

  for (const task of tasks) {
    if (task.done || !task.dueDate) continue;
    const time = task.time ?? '09:00';
    const due = dateAtTime(task.dueDate, time);
    const at = new Date(due.getTime() - 10 * 60_000);
    if (at <= now || at.getTime() - now.getTime() > 30 * 24 * 60 * 60_000) continue;
    reminders.push({
      id: `task-${task.id}`,
      title: `Task at ${formatTime(time)}`,
      body: task.title,
      at,
    });
  }

  for (const event of events) {
    const start = new Date(event.start);
    if (Number.isNaN(start.getTime())) continue;
    const at = new Date(start.getTime() - 10 * 60_000);
    if (at <= now || at.getTime() - now.getTime() > 30 * 24 * 60 * 60_000) continue;
    reminders.push({
      id: `event-${event.id}`,
      title: `${event.title} in 10 minutes`,
      body: event.location ? `At ${event.location}` : `Today at ${formatTime(new Date(event.start).toTimeString().slice(0, 5))}`,
      at,
    });
  }

  return reminders.sort((a, b) => a.at.getTime() - b.at.getTime()).slice(0, 40);
}

export async function syncReminders(
  tasks: Task[],
  events: CalendarEvent[],
  enabled: boolean,
): Promise<number> {
  if (!enabled) {
    await cancelReminders();
    return 0;
  }
  const granted = await requestNotificationPermission();
  if (!granted) return 0;

  const now = new Date();
  const reminders = buildReminders(tasks, events, now);

  if (Platform.OS === 'web') {
    webTimers.forEach((timer) => clearTimeout(timer));
    webTimers = [];
    for (const reminder of reminders) {
      const delay = reminder.at.getTime() - now.getTime();
      if (delay > 0) {
        webTimers.push(
          setTimeout(() => {
            showWebNotification(reminder.title, reminder.body).catch(() => undefined);
          }, delay),
        );
      }
    }
    return reminders.length;
  }

  const Notifications = getNative();
  if (!Notifications) return 0;
  await Notifications.cancelAllScheduledNotificationsAsync();
  let scheduled = 0;
  for (const reminder of reminders) {
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: reminder.title,
          body: reminder.body,
          data: { id: reminder.id, date: toDateKey(reminder.at) },
          sound: true,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: reminder.at,
          channelId: 'luma-reminders',
        },
      });
      scheduled += 1;
    } catch {
      // Skip reminders the OS refuses; the rest still schedule.
    }
  }
  return scheduled;
}
