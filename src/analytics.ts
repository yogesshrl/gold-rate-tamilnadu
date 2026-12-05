import { getAnalytics, logEvent, logScreenView, setUserProperty } from '@react-native-firebase/analytics';
import { SCREENSHOT_MODE } from './ads';
import { streakBand } from './lib/streak';

/**
 * Anonymous usage stats (Firebase Analytics, aarathi project). No names or accounts: Firebase
 * counts devices by its own app-instance ID. Ad ID collection and ad signals are off in
 * firebase.json; AdMob handles ads separately. Every call is fire-and-forget and never throws,
 * so analytics can never break the app.
 *
 * Events, as they appear in the Firebase console:
 *   screen_view           which tab people use (rates, calculator, history)
 *   streak_day            once per day on the first open, with the current streak length
 *   bill_calculated       the calculator produced a bill (once per visit to the tab)
 *   notification_open     the app was opened from the daily rate push, with its mood
 *   language_change       the language was switched
 * User properties: app_language, streak_band (1, 2-3, 4-6, 7-13, 14+) for audiences.
 */

const analytics = () => getAnalytics();

function safely(run: () => unknown) {
  if (SCREENSHOT_MODE) return;
  try {
    const result = run();
    if (result instanceof Promise) result.catch(() => {});
  } catch {
    // Missing native module (for example Expo Go): ignore.
  }
}

export const track = {
  tab: (tab: string) => safely(() => logScreenView(analytics(), { screen_name: tab, screen_class: tab })),
  streakDay: (streak: number) =>
    safely(async () => {
      await setUserProperty(analytics(), 'streak_band', streakBand(streak));
      await logEvent(analytics(), 'streak_day', { streak });
    }),
  billCalculated: () => safely(() => logEvent(analytics(), 'bill_calculated')),
  notificationOpen: (mood: string) => safely(() => logEvent(analytics(), 'notification_open', { mood })),
  language: (lang: string, changed: boolean) =>
    safely(async () => {
      await setUserProperty(analytics(), 'app_language', lang);
      if (changed) await logEvent(analytics(), 'language_change', { lang });
    }),
};
