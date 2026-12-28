// RK-44: the "Next game" box at the top of the right column (team page, player page): the team's next game from the
// schedule the site already has (`schedule.json`, as the games list's upcoming rows), and who missed its last game
// (the box score of the latest game in our data). The site has no injury report: nothing here says who will play next.

import { newerThanLast } from './notLoaded.ts';
import { scheduleTags, type ScheduleTags } from './scheduleTags.ts';
import { notPlayedIn, teamGamesNewest, type NotPlayed } from './sideColumn.ts';
import type { Game, ScheduleEntry } from './types.ts';
import { easternToday } from './today.ts';
import { dayShort, localTime } from '../app/labels.ts';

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

const isoDay = (d: Date, timeZone?: string) => d.toLocaleDateString('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' });
/** From this hour on (his time) today's game is "tonight". */
const EVENING_HOUR = 17;

/**
 * RK-52: when the next game is, short and in his own time: "tonight 8:00 PM", "today 1:00 PM", "tomorrow 7:30 PM",
 * "Sun, Dec 27 6:00 PM"; "playing now"; with no start time yet the day (US Eastern) and "time not set yet".
 */
export function nextGameWords(n: NextGame, now: Date, timeZone?: string): string {
  if (n.live) return 'playing now';
  const day = n.tip ? isoDay(new Date(n.tip), timeZone) : n.date;
  const today = n.tip ? isoDay(now, timeZone) : easternToday(now);
  const tomorrow = new Date(Date.parse(`${today}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
  const hour = n.tip ? Number(new Date(n.tip).toLocaleTimeString('en-GB', { timeZone, hour: '2-digit' }).slice(0, 2)) : 0;
  const word = day === today ? (hour >= EVENING_HOUR ? 'tonight' : 'today') : day === tomorrow ? 'tomorrow' : dayShort(day);
  return `${word}${n.tip ? ` ${localTime(n.tip, timeZone)}` : ', time not set yet,'}`;
}

export type PlayedGame = Pick<ScheduleEntry, 'date' | 'away' | 'home'>;
/** RK-63: the team's newest played game of the season, also one with no data yet (`missing`, RK-47); null with none. */
export function lastPlayed(games: Game[], missing: readonly ScheduleEntry[], team: string, season: string): PlayedGame | null {
  const g = teamGamesNewest(games, team, season)[0];
  const newer = newerThanLast(missing, g ?? null);
  return newer ?? (g ? { date: g.date, away: g.away.tri, home: g.home.tri } : null);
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

/**
 * RK-59: of the team-mates who missed the last game, those `player` was on the floor with this season (for this team),
 * and those he never was: there is no "with" to compare them to, so the button leaves them out.
 */
export function sharedFloor(out: NotPlayed[], games: Game[], team: string, season: string, player: number): { picked: NotPlayed[]; never: NotPlayed[] } {
  const his = teamGamesNewest(games, team, season).flatMap((g) => {
    const me = g.players.find((p) => p.id === player && p.team === team);
    return me?.stints.length ? [{ g, me }] : [];
  });
  const together = (id: number) =>
    his.some(({ g, me }) => g.players.some((p) => p.id === id && p.team === team && p.stints.some(([a, b]) => me.stints.some(([c, d]) => Math.min(b, d) > Math.max(a, c)))));
  const mates = out.filter((p) => p.id !== player);
  return { picked: mates.filter((p) => together(p.id)), never: mates.filter((p) => !together(p.id)) };
}

/** The tooltip of the "Missed the last game" line. */
export const MISSED_TITLE = "From the last game's box score. This is not an injury report.";
