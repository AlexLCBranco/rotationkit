// RK-47: a game that was played but whose rotation data is not in our files yet. The schedule alone tells: its start was
// more than 4 hours ago and it has no data. The screens ask app/notLoaded.ts (private site only), never this file.

import { inSet } from './gameSet.ts';
import type { Selection } from './patterns.ts';
import { matchesRest, type RestInfo } from './rest.ts';
import type { ScheduleEntry } from './types.ts';

export const NOT_LOADED = 'Game played, data not available yet';

/** A game that started longer ago than this is over. */
export const PLAYED_AFTER_MS = 4 * 3_600_000;

const byDate = (a: { date: string; id: string }, b: { date: string; id: string }) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id);

/**
 * The schedule's played games with no data, oldest first. `loaded`: ids of the games in our data. A game with no start
 * time cannot be told apart from one still to come, so it is left out; preseason and All-Star games never count.
 */
export function playedNotLoaded(schedule: readonly ScheduleEntry[], loaded: ReadonlySet<string>, now: number): ScheduleEntry[] {
  return schedule
    .filter((e) => !loaded.has(e.id) && !!e.tip && !!e.home && !!e.away && !e.id.startsWith('001') && !e.id.startsWith('003') && now - Date.parse(e.tip) > PLAYED_AFTER_MS)
    .sort(byDate);
}

/**
 * Of a team's missing games, those the selection would hold if they had data: same set, home / away and rest, and
 * inside "last N". With / without a player is not known before the data is there: such a game counts.
 */
export function missingFrom(sel: Pick<Selection, 'team' | 'filters' | 'games'>, missing: readonly ScheduleEntry[], rest: ReadonlyMap<string, RestInfo>): ScheduleEntry[] {
  const { team, filters: f } = sel;
  const fit = missing.filter(
    (e) =>
      (e.home === team || e.away === team) &&
      inSet(e.id, f.set ?? 'regular') &&
      (f.venue === 'all' || (f.venue === 'home' ? e.home : e.away) === team) &&
      (!f.rest || matchesRest(rest.get(e.id)?.rest, f.rest)),
  );
  if (f.window === 'season' || !fit.length) return fit;
  const lastN = new Set([...sel.games, ...fit].sort(byDate).slice(-f.window).map((g) => g.id));
  return fit.filter((e) => lastN.has(e.id));
}

/** The newest missing game when it is newer than the last game we have (`last`: null = none); else null. */
export function newerThanLast(missing: readonly ScheduleEntry[], last: { date: string; id: string } | null): ScheduleEntry | null {
  const e = [...missing].sort(byDate).at(-1);
  return e && (!last || byDate(e, last) > 0) ? e : null;
}

/** "1 played game not in these numbers yet" */
export const notInNumbers = (n: number) => `${n} played game${n === 1 ? '' : 's'} not in these numbers yet`;
