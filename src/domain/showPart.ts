// RK-53 (private site): the player page's "Show": the whole game, only its 2nd half or only its 4th quarter. Overtime is
// in neither part (the 2nd half ends with the 4th quarter).

import { blowoutIntervals } from './patterns.ts';
import { PATTERN_CONFIG } from './config.ts';
import { formatClock, periodAt, periodEnd, periodStart, REG_PERIODS, REGULATION_LEN } from './time.ts';
import type { Game, Stint } from './types.ts';

export type ShowPart = 'h2' | 'q4';
/** Seconds since tip-off where a part starts and ends, and its quarters. */
export const PARTS: Record<ShowPart, { from: number; to: number; periods: number[]; words: string }> = {
  h2: { from: periodStart(3), to: periodEnd(REG_PERIODS), periods: [3, 4], words: '2nd half' },
  q4: { from: periodStart(REG_PERIODS), to: periodEnd(REG_PERIODS), periods: [4], words: '4th quarter' },
};
export const isShowPart = (s: unknown): s is ShowPart => s === 'h2' || s === 'q4';

/** Seconds on court between two moments of the game. */
export const secondsIn = (stints: readonly Stint[], from: number, to: number) => stints.reduce((x, [a, b]) => x + Math.max(0, Math.min(b, to) - Math.max(a, from)), 0);

/**
 * His stints inside a part, with their points (parallel; null = no data). The game files cut every stint at a quarter
 * break, so a stint that runs into the part leaves exactly its piece here, with that piece's own points, +/- and fouls.
 */
export function partStints(stints: readonly Stint[], pts: number[] | null, part: ShowPart): { stints: Stint[]; pts: number[] | null } {
  const { from, to } = PARTS[part];
  const keep = stints.map((s, i) => ({ s, p: pts?.[i] ?? 0 })).filter(({ s: [a, b] }) => Math.min(b, to) > Math.max(a, from) || (a === b && a > from && a < to));
  return {
    stints: keep.map(({ s: [a, b, pm, fouls] }) => [Math.max(a, from), Math.min(b, to), pm, ...(fouls ? [fouls] : [])] as Stint),
    pts: pts ? keep.map((k) => k.p) : null,
  };
}

/** A bar's words when zoomed: the clock it ran from and to, "12:00 to 8:38", "5:10 to end"; over a quarter break "Q3 5:10 to Q4 8:38". */
export function clockRange(a: number, b: number): string {
  const [p, q] = [periodAt(a + 0.05), periodAt(b)];
  const [from, to] = [formatClock(periodEnd(p) - a), b >= periodEnd(q) ? 'end' : formatClock(periodEnd(q) - b)];
  return p === q || b <= a ? `${from} to ${to}` : `Q${p} ${from} to Q${q} ${to}`;
}

/** Average seconds in a part over the games he played (0 in a game he did not play that part). */
export function partAverage(games: Game[], player: number, team: string, from: number, to: number): number | null {
  const played = games.flatMap((g) => g.players.filter((p) => p.id === player && p.team === team && p.played && p.stints.length > 0));
  return played.length ? played.reduce((x, p) => x + secondsIn(p.stints, from, to), 0) / played.length : null;
}

/** RK-54: his overtime: seconds in all, and in how many games; null when he played none. */
export function overtime(games: Game[], player: number, team: string): { seconds: number; games: number } | null {
  const secs = games.flatMap((g) => g.players.filter((p) => p.id === player && p.team === team && p.played).map((p) => secondsIn(p.stints, REGULATION_LEN, Infinity))).filter((s) => s > 0);
  return secs.length ? { seconds: secs.reduce((x, s) => x + s, 0), games: secs.length } : null;
}

/** RK-54: seconds in each regulation half; overtime is in neither. */
export const halves = (stints: readonly Stint[]): [number, number] => [secondsIn(stints, 0, PARTS.h2.from), secondsIn(stints, PARTS.h2.from, REGULATION_LEN)];

/**
 * He sat the rest of the game in garbage time: he left (or never came back) before the 4th quarter ended and the blowout
 * rule's time ran while he sat. The lead is the one when he sat down, or, if it was not a blowout yet, when garbage time
 * began. Null when he finished the game or there was no garbage time after he left.
 */
export function satTheRest(g: Game, team: string, stints: readonly Stint[]): string | null {
  const out = Math.max(0, ...stints.filter(([a]) => a < REGULATION_LEN).map(([, b]) => Math.min(b, REGULATION_LEN)));
  const garbage = blowoutIntervals(g).find(([a, b]) => a < REGULATION_LEN && b > out);
  if (out >= REGULATION_LEN || !garbage) return null;
  const at = (t: number) => (g.margin.filter(([x]) => x <= t).at(-1)?.[1] ?? 0) * (g.home.tri === team ? 1 : -1);
  const m = Math.abs(at(out)) >= PATTERN_CONFIG.blowout.margin ? at(out) : at(Math.max(out, garbage[0]));
  return `sat the rest · ${m > 0 ? 'up' : 'down'} ${Math.abs(m)}`;
}
