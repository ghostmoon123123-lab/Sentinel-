/**
 * Local reminders (no push server, no device token leaves the phone).
 *
 *  - Monthly security review: on the 1st of each month at 10:00.
 *  - Breach re-check: 90 days after the oldest monitored email's last check.
 *
 * Local notifications work in Expo Go on iOS. Notification text never
 * includes personal data, because it can appear on the lock screen.
 */
import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { RECHECK_DAYS } from '@/engine/checks/exposure';
import { log } from '@/lib/logger';
import { useSentinel } from '@/store';

let handlerSet = false;

function ensureHandler() {
  if (handlerSet || Platform.OS === 'web') return;
  handlerSet = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const res = await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: false, allowBadge: false } });
  return res.granted;
}

async function reschedule() {
  const s = useSentinel.getState();
  const prefs = s.preferences.notifications;
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!prefs.enabled || s.workspace === 'demo') return;
  const perm = await Notifications.getPermissionsAsync();
  if (!perm.granted) return;

  if (prefs.monthlyReview) {
    await Notifications.scheduleNotificationAsync({
      content: { title: 'Monthly security review', body: 'Take five minutes to review your open recommendations.' },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.MONTHLY, day: 1, hour: 10, minute: 0 },
    });
  }

  if (prefs.breachRecheck) {
    const ws = s.data.personal;
    const oldest = ws.emails
      .map((e) => (e.lastCheckedAt ? Date.parse(e.lastCheckedAt) : null))
      .filter((t): t is number => t !== null)
      .sort((a, b) => a - b)[0];
    if (oldest) {
      const due = Math.max(oldest + RECHECK_DAYS * 86_400_000, Date.now() + 3600_000);
      await Notifications.scheduleNotificationAsync({
        content: { title: 'Time to re-check for breaches', body: 'New breaches are disclosed every week. Re-run your email checks in SENTINEL.' },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: due },
      });
    }
  }
}

/** Keeps scheduled reminders in sync with preferences and data. */
export function useNotificationSync() {
  const prefs = useSentinel((s) => s.preferences.notifications);
  const workspace = useSentinel((s) => s.workspace);
  const lastChecks = useSentinel((s) => s.data.personal.emails.map((e) => e.lastCheckedAt ?? '').join('|'));

  useEffect(() => {
    if (Platform.OS === 'web') return;
    ensureHandler();
    reschedule().catch((error) => log.warn('notifications.reschedule', error));
  }, [prefs, workspace, lastChecks]);
}
