export type Streak = { count: number; lastDate: string | null };

export const EMPTY_STREAK: Streak = { count: 0, lastDate: null };

/** Adds `days` to a YYYY-MM-DD date. */
export function addDays(iso: string, days: number): string {
  const date = new Date(iso + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/**
 * Records an app open on `today`. Opening on consecutive days grows the streak;
 * missing a day starts again at 1. A second open on the same day changes nothing.
 */
export function recordVisit(streak: Streak, today: string): { streak: Streak; isNewDay: boolean } {
  if (streak.lastDate === today) return { streak, isNewDay: false };
  const continued = streak.lastDate !== null && streak.lastDate === addDays(today, -1);
  return { streak: { count: continued ? streak.count + 1 : 1, lastDate: today }, isNewDay: true };
}

/** Accepts only a well-formed saved streak, otherwise starts fresh. */
export function parseStreak(raw: string | null): Streak {
  try {
    const value = JSON.parse(raw ?? 'null');
    if (
      value &&
      Number.isInteger(value.count) &&
      value.count >= 0 &&
      (value.lastDate === null || /^\d{4}-\d{2}-\d{2}$/.test(value.lastDate))
    ) {
      return { count: value.count, lastDate: value.lastDate };
    }
  } catch {}
  return EMPTY_STREAK;
}

export const WEEKLY_GOAL = 7;

/** How full the weekly ring is: 1 day = 1/7, 7 days = full, 8 days starts a new week at 1/7. */
export function weeklyProgress(count: number): number {
  if (count <= 0) return 0;
  return (((count - 1) % WEEKLY_GOAL) + 1) / WEEKLY_GOAL;
}

/** Groups a streak length into bands so analytics audiences stay readable. */
export function streakBand(days: number): string {
  if (days >= 14) return '14+';
  if (days >= 7) return '7-13';
  if (days >= 4) return '4-6';
  if (days >= 2) return '2-3';
  return '1';
}
