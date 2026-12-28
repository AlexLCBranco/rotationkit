// RK-58 (private site): every player's last game, in one small file made at build time (`<season>/last.json`), so Home's
// "My players" costs one request however many players are starred. His last game = the newest game of the team he is
// with now, also when he missed it.

import { buildAppearances } from './availability.ts';
import { quarterStats } from './gameChart.ts';
import { teamsOf } from './players.ts';
import { notPlayedIn } from './sideColumn.ts';
import { formatClock, periodEnd, periodStart, REG_PERIODS } from './time.ts';
import type { Game } from './types.ts';

export interface LastGame {
  id: number;
  name: string;
  /** His team now: a traded player's newest one. */
  team: string;
  game: string;
  date: string;
  opp: string;
  home: boolean;
  /** He played: seconds in the game (overtime too), in each half (regulation), and on court in the 4th (seconds into it). */
  min?: number;
  half?: [number, number];
  q4?: [number, number][];
  /** He did not: the game page's words ("OUT – injury/illness") and the source's detail. */
  out?: { tag: string; detail?: string };
}

/** `games`: a season's, oldest first. One line per player listed in any of them. */
export function buildLastGames(games: Game[]): LastGame[] {
  const idx = buildAppearances(games);
  const names = new Map<number, string>();
  const listed = new Map<number, string>();
  const newest = new Map<string, Game>();
  for (const g of games) {
    for (const p of [...(g.inactive ?? []), ...g.players]) {
      names.set(p.id, p.name);
      listed.set(p.id, p.team);
    }
    newest.set(g.home.tri, g).set(g.away.tri, g);
  }
  return [...names].flatMap(([id, name]): LastGame[] => {
    const team = teamsOf(idx, id).at(-1) ?? listed.get(id)!;
    const g = newest.get(team);
    if (!g) return [];
    const home = g.home.tri === team;
    const base = { id, name, team, game: g.id, date: g.date, opp: home ? g.away.tri : g.home.tri, home };
    const p = g.players.find((x) => x.id === id && x.team === team);
    if (!p?.played || !p.stints.length) {
      const why = notPlayedIn(g, team).find((x) => x.id === id);
      return [{ ...base, out: { tag: why?.tag ?? 'Did not play', ...(why?.detail ? { detail: why.detail } : {}) } }];
    }
    const per = quarterStats(p, g.periods).map((q) => q.min);
    const [a, b] = [periodStart(REG_PERIODS), periodEnd(REG_PERIODS)];
    const q4 = p.stints.map(([s, e]): [number, number] => [Math.max(s, a) - a, Math.min(e, b) - a]).filter(([s, e]) => e > s);
    return [{ ...base, min: per.reduce((x, y) => x + y, 0), half: [per[0]! + per[1]!, per[2]! + per[3]!], q4 }];
  });
}

/** The starred players' lines, newest game first, then by name; `none` = starred, but in no game of this season. */
export function myLines(file: LastGame[], stars: readonly number[]): { lines: LastGame[]; none: number[] } {
  const byId = new Map(file.map((x) => [x.id, x]));
  const lines = stars.flatMap((id) => byId.get(id) ?? []).sort((a, b) => b.date.localeCompare(a.date) || a.name.localeCompare(b.name));
  return { lines, none: stars.filter((id) => !byId.has(id)) };
}

const LEN = periodEnd(REG_PERIODS) - periodStart(REG_PERIODS);
/** "4th quarter: on the court 12:00 to 7:10, 3:02 to 0:00". */
export function q4Words(q4: readonly [number, number][]): string {
  return q4.length ? `4th quarter: on the court ${q4.map(([a, b]) => `${formatClock(LEN - a)} to ${formatClock(LEN - b)}`).join(', ')}` : '4th quarter: did not play in it';
}
