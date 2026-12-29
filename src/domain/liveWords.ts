// RK-68 (private site only): which games are being played now, and the words that say how fresh the live data is.

import { PLAYED_AFTER_MS } from './notLoaded.ts';
import { formatClock, periodAt, periodEnd, REG_PERIODS } from './time.ts';
import type { Game, PlayerGame, ScheduleEntry } from './types.ts';

/** What /api/live says: not started, being played (`game.soFar` is set), or over. */
export type LiveAnswer = { state: 'soon' } | { state: 'live' | 'final'; game: Game };

/** On now, by the schedule: started, less than 4 hours ago, not over and not in our data. */
export const onNow = (e: ScheduleEntry, loaded: ReadonlySet<string>, now: number): boolean =>
  !!e.tip && !!e.home && !!e.away && e.status !== 'final' && !loaded.has(e.id) && /^00[2456]/.test(e.id) && now >= Date.parse(e.tip) && now - Date.parse(e.tip) <= PLAYED_AFTER_MS;

const periodWords = (p: number) => (p <= REG_PERIODS ? `Q${p}` : p === REG_PERIODS + 1 ? 'OT' : `${p - REG_PERIODS}OT`);
/** "Q3 4:12"; "end of Q3" when that quarter's clock is at 0:00. */
export function soFarClock(t: number): string {
  if (t <= 0) return 'Q1 12:00';
  const p = periodAt(t);
  const left = periodEnd(p) - t;
  return left < 1 ? `end of ${periodWords(p)}` : `${periodWords(p)} ${formatClock(left)}`;
}

/** "updated 20 s ago"; from a minute on "updated 2 min ago". */
export function agoWords(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  return `updated ${s < 60 ? `${s} s` : `${Math.floor(s / 60)} min`} ago`;
}

/** On the court at this moment; null between quarters (nobody is) and once the game is over. */
export function onCourtNow(g: Game, p: PlayerGame): boolean | null {
  if (!g.soFar || g.soFar === periodEnd(periodAt(g.soFar))) return null;
  return p.stints.some(([s, e]) => e === g.soFar && e > s);
}
