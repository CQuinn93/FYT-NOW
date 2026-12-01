// Local reminders: training-day mornings, an evening nudge if the session isn't done,
// and weekly check-in reminders. Everything is scheduled on-device (no server, no push).
//
// The schedule is rebuilt whenever the plan, logs or check-ins change, so moved, cancelled
// and completed sessions never trigger stale reminders. iOS keeps at most 64 pending local
// notifications, so we only schedule the next two weeks.

import * as Notifications from 'expo-notifications';
import { AndroidImportance, IosAuthorizationStatus } from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { checkInForWeek, planWeekOf } from './checkins';
import { addDays, fromISO, todayISO } from './dates';
import { allSessions } from './plan';
import { useStore } from './store';
import type { CheckIn, DayLog, NotificationSettings, Profile, Session, Week } from './types';

export const notificationsSupported = Platform.OS !== 'web';
const CHANNEL = 'reminders';
const DAYS_AHEAD = 14;
const MAX_PENDING = 60;

if (notificationsSupported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
}

/** Ask for permission (creating the Android channel first). Returns true if granted. */
export async function requestNotificationPermission(): Promise<boolean> {
  if (!notificationsSupported) return false;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, { name: 'Training reminders', importance: AndroidImportance.HIGH });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const res = await Notifications.requestPermissionsAsync();
  return res.granted || res.ios?.status === IosAuthorizationStatus.PROVISIONAL;
}

interface Planned {
  id: string;
  at: Date;
  title: string;
  body: string;
  url: string;
}

const at = (iso: string, hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  const d = fromISO(iso);
  d.setHours(h, m, 0, 0);
  return d;
};

const sessionLabel = (s: Session) => (s.distanceKm ? `${s.title}` : `${s.title} · ${s.minutes} min`);

/** Pure: what should be scheduled right now. */
export function buildSchedule(profile: Profile, plan: Week[], logs: Record<string, DayLog>, checkIns: CheckIn[], settings: NotificationSettings, now = new Date()): Planned[] {
  if (!settings.enabled) return [];
  const today = todayISO();
  const completed = new Set(Object.values(logs).flatMap((l) => l.completed));
  const out: Planned[] = [];

  const upcoming = allSessions(plan).filter((s) => s.status !== 'skipped' && !completed.has(s.id) && s.date >= today && s.date <= addDays(today, DAYS_AHEAD));
  const byDay = new Map<string, Session[]>();
  for (const s of upcoming) byDay.set(s.date, [...(byDay.get(s.date) ?? []), s]);

  for (const [date, list] of byDay) {
    const main = list.find((s) => s.kind !== 'gym') ?? list[0];
    const extra = list.length > 1 ? ` + ${list.length - 1} more` : '';
    out.push({
      id: `am-${date}`,
      at: at(date, settings.workoutTime),
      title: main.kind === 'race' ? 'Race day. You’ve got this.' : `Today: ${sessionLabel(main)}${extra}`,
      body: main.adjustedNote ?? (main.kind === 'gym' ? 'Strength keeps you running injury-free. 25–40 minutes.' : 'Tap to see the session and start the guided timer.'),
      url: `/workout/${main.id}`,
    });
    if (settings.eveningNudge) {
      out.push({
        id: `pm-${date}`,
        at: at(date, '19:30'),
        title: `Still time for ${main.title.toLowerCase()}?`,
        body: 'If today got away from you, rearrange it for another day this week or cancel it — your plan adjusts.',
        url: '/today',
      });
    }
  }

  if (settings.checkIns) {
    const week = planWeekOf(profile.planStart, today);
    if (!checkIns.length && profile.planStart > today) {
      out.push({ id: 'ci-start', at: at(addDays(profile.planStart, -1), '18:00'), title: 'Take your starting photos', body: 'Your plan starts tomorrow. Two minutes now = a fair comparison every week.', url: '/check-in' });
    }
    for (let w = Math.max(1, week); w <= week + 2; w++) {
      if (checkInForWeek(checkIns, w)) continue;
      const day = addDays(profile.planStart, (w - 1) * 7);
      out.push({ id: `ci-${w}`, at: at(day < today ? today : day, '09:00'), title: `Week ${w} check-in`, body: 'Photos + a weigh-in, compared side by side with your start.', url: '/check-in' });
    }
  }

  return out
    .filter((p) => p.at.getTime() > now.getTime() + 60_000)
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .slice(0, MAX_PENDING);
}

async function apply(planned: Planned[]) {
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const p of planned) {
    await Notifications.scheduleNotificationAsync({
      identifier: p.id,
      content: { title: p.title, body: p.body, data: { url: p.url }, sound: 'default' },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: p.at, ...(Platform.OS === 'android' ? { channelId: CHANNEL } : {}) },
    });
  }
}

/** Keeps the device's scheduled reminders in step with the plan. Mount once, near the root. */
export function useNotificationSync() {
  const { ready, profile, plan, logs, checkIns, notify } = useStore();
  const last = useRef('');

  useEffect(() => {
    if (!notificationsSupported || !ready) return;
    const planned = profile ? buildSchedule(profile, plan, logs, checkIns, notify) : [];
    const sig = JSON.stringify(planned.map((p) => [p.id, p.at.getTime(), p.title, p.body]));
    if (sig === last.current) return;
    // Debounce: logs change on every meal tick; only reschedule once things settle.
    const t = setTimeout(async () => {
      last.current = sig;
      try {
        if (planned.length) {
          const perm = await Notifications.getPermissionsAsync();
          if (!perm.granted && perm.ios?.status !== IosAuthorizationStatus.PROVISIONAL) return;
        }
        await apply(planned);
      } catch {
        last.current = '';
      }
    }, 1200);
    return () => clearTimeout(t);
  }, [ready, profile, plan, logs, checkIns, notify]);
}

/** Opens the screen a reminder points at when the user taps it (cold start or running). */
export function useNotificationTaps() {
  useEffect(() => {
    if (!notificationsSupported) return;
    const open = (r: Notifications.NotificationResponse | null) => {
      const url = r?.notification.request.content.data?.url;
      if (typeof url === 'string') router.push(url as never);
    };
    let alive = true;
    Notifications.getLastNotificationResponseAsync().then((r) => {
      if (!alive || !r) return;
      open(r);
      Notifications.clearLastNotificationResponseAsync();
    });
    const sub = Notifications.addNotificationResponseReceivedListener(open);
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);
}
