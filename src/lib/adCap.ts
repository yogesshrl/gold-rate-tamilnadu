/**
 * Decides whether a full-screen ad may be shown, so a user sees at most one per day
 * and never in the first minute after opening the app.
 */
export const MIN_SESSION_MS = 60_000;

export function mayShowFullScreenAd(args: {
  /** YYYY-MM-DD of the last full-screen ad shown, or null if never */
  lastShownDate: string | null;
  today: string;
  sessionStartedAt: number;
  now: number;
}): boolean {
  if (args.lastShownDate === args.today) return false;
  return args.now - args.sessionStartedAt >= MIN_SESSION_MS;
}

/** Local calendar date as YYYY-MM-DD. */
export function localDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
