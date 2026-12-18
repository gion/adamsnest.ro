// The carol leads the homepage only around Christmas. The site rebuilds daily
// (deploy cron), so the homepage section disappears by itself after SEASON_END.
// /colind/ (the greeting page) stays up all year.
export const SEASON_START = '2026-12-01';
export const SEASON_END = '2027-01-08';

export function inSeason(now = new Date()): boolean {
  const md = now.toISOString().slice(5, 10);
  // Dec 1 … Jan 7 every year.
  return md >= SEASON_START.slice(5) || md < SEASON_END.slice(5);
}
