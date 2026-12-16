// RK-44: the "Next game" box at the top of the right column (team page, player page): the team's next game from the
// schedule the site already has (`schedule.json`, as the games list's upcoming rows), and who missed its last game
// (the box score of the latest game in our data). The site has no injury report: nothing here says who will play next.

import { scheduleTags, type ScheduleTags } from './scheduleTags.ts';
import { notPlayedIn, teamGamesNewest, type NotPlayed } from './sideColumn.ts';
import type { Game, ScheduleEntry } from './types.ts';

export interface NextGame {
  id: string;
  /** US Eastern date of the game (the schedule's day). */
  date: string;
  /** Tip-off, UTC ISO; absent while the time is not set. */
  tip?: string;
  /** "" while the opponent is not decided yet (a knockout game). */
  opp: string;
  home: boolean;
  live: boolean;
  /** B2B 1 / B2B 2, the same marks as the schedule chips. */
  tags: ScheduleTags | undefined;
}

/** Preseason (001) and All-Star (003) games are never "next" (same rule as the games list's upcoming rows). */
const counts = (id: string) => !id.startsWith('001') && !id.startsWith('003');

/**
 * The team's next game: the first game of the schedule, from `today` (US Eastern date) on, that is not finished and
 * not in our data yet. A game today that has not been played yet is the next game. Null when the schedule has none.
 */
export function nextGame(schedule: ScheduleEntry[], team: string, played: ReadonlySet<string>, today: string): NextGame | null {
  const e = schedule
    .filter((g) => (g.home === team || g.away === team) && counts(g.id) && g.status !== 'final' && !played.has(g.id) && g.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id))[0];
  if (!e) return null;
  const home = e.home === team;
  return { id: e.id, date: e.date, ...(e.tip ? { tip: e.tip } : {}), opp: home ? e.away : e.home, home, live: e.status === 'live', tags: scheduleTags(schedule, team).get(e.id) };
}

export interface MissedLast {
  game: Game;
  home: boolean;
  opp: string;
  out: NotPlayed[];
}

/** Who did not play for the team in its latest game of the season, with the box score's reasons; null with no game. */
export function missedLastGame(games: Game[], team: string, season: string): MissedLast | null {
  const g = teamGamesNewest(games, team, season)[0];
  if (!g) return null;
  const home = g.home.tri === team;
  return { game: g, home, opp: home ? g.away.tri : g.home.tri, out: notPlayedIn(g, team) };
}

/** The tooltip of the "Missed the last game" line. */
export const MISSED_TITLE = "From the last game's box score. This is not an injury report.";
