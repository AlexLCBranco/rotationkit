// RK-34 "4th quarter: rest and return": main players who start the regulation 4th quarter, sit for a while in the
// middle of it and come back to finish it, in close games.
// A player's game counts when, in the regulation 4th quarter (overtime never counts):
//   - he is on court at 12:00 (the start of the quarter),
//   - he leaves and comes back in the same quarter,
//   - he is on court without a break for the last 2:00 (RR.lastSeconds),
//   - the game is close by the Closers rule (isCloseGame, CLOSE_GAME in config.ts).
// Stints that touch (out and back in at the same clock) are one stretch. With more than one rest, he "sits" at his
// first exit, "comes back" at the start of the stretch that finishes the quarter, and the rest is all the time off
// in between.
// "Main players": per team, the top RR.topPerTeam players by minutes per game over the team's games of the set.
// The data is one small file per season, generated at build time from the game files (scripts/lib/generated.ts),
// and the player page builds the same rows from the team's own games (fromGame), so both count the same.

import { isCloseGame } from './closers.ts';
import { median } from './patterns.ts';
import { inSet, type GameSet } from './gameSet.ts';
import { periodStart, REG_PERIOD_LEN, REG_PERIODS } from './time.ts';
import type { Game } from './types.ts';

export const RR = {
  /** On court without a break for this many seconds at the end of the 4th. */
  lastSeconds: 120,
  /** Main players: the top N of each team by minutes per game. */
  topPerTeam: 5,
} as const;

/** Clock noise in the stored stints (0.1 s rounding). */
const EPS = 0.5;

/** One player in one game: [id, 0 = away / 1 = home, box-score seconds, his regulation-Q4 stints (close games only)
 * as [start, end] seconds since the start of the 4th (0 = 12:00, 720 = 0:00)]. */
export type RRPlayer = [id: number, side: 0 | 1, sec: number, q4?: [number, number][]];
/** One game: [id, date, away, home, close (1) or not (0), players who played]. */
export type RRGame = [id: string, date: string, away: string, home: string, close: 0 | 1, players: RRPlayer[]];
export interface RRFile {
  /** Player id → full name. */
  names: Record<number, string>;
  /** Player id → family name, when the box score has it (the phone shows it, RK-29). */
  last?: Record<number, string>;
  games: RRGame[];
}

export interface RestReturn {
  /** Clock left in the quarter when he first sat down, in seconds (7:30 → 450). */
  sit: number;
  /** Clock left when he came back for good. */
  back: number;
  /** Seconds off court in between. */
  rest: number;
}

/** Does this 4th quarter count (on at 12:00, out, back, on for the last 2:00)? Stints in seconds since 12:00. */
export function restAndReturn(stints: [number, number][]): RestReturn | null {
  const runs: [number, number][] = [];
  for (const [s, e] of [...stints].filter(([s, e]) => e > s).sort((a, b) => a[0] - b[0])) {
    const last = runs.at(-1);
    if (last && s <= last[1] + EPS) last[1] = Math.max(last[1], e);
    else runs.push([s, e]);
  }
  if (runs.length < 2) return null;
  const first = runs[0]!;
  const end = runs.at(-1)!;
  if (first[0] > EPS) return null;
  if (end[1] < REG_PERIOD_LEN - EPS || end[0] > REG_PERIOD_LEN - RR.lastSeconds + EPS) return null;
  const onBetween = runs.slice(1, -1).reduce((x, [s, e]) => x + e - s, 0);
  return { sit: REG_PERIOD_LEN - first[1], back: REG_PERIOD_LEN - end[0], rest: end[0] - first[1] - onBetween };
}

const r1 = (x: number) => Math.round(x * 10) / 10;

/** A game file → its line in the season file. Q4 stints only for close games (the only ones looked at). */
export function fromGame(g: Game): RRGame {
  const close = isCloseGame(g);
  const q4s = periodStart(REG_PERIODS);
  const players: RRPlayer[] = [];
  for (const p of g.players) {
    if (!p.played || !p.stints.some(([s, e]) => e > s)) continue;
    const side = p.team === g.home.tri ? 1 : 0;
    const row: RRPlayer = [p.id, side, Math.round(p.min)];
    if (close) {
      row[3] = p.stints
        .map(([s, e]): [number, number] => [r1(Math.max(s, q4s) - q4s), r1(Math.min(e, q4s + REG_PERIOD_LEN) - q4s)])
        .filter(([s, e]) => e > s);
    }
    players.push(row);
  }
  return [g.id, g.date, g.away.tri, g.home.tri, close ? 1 : 0, players];
}

export function buildRRFile(games: Game[]): RRFile {
  const names: Record<number, string> = {};
  const last: Record<number, string> = {};
  for (const g of games)
    for (const p of g.players) {
      names[p.id] = p.name;
      if (p.last) last[p.id] = p.last;
    }
  return { names, last, games: games.map(fromGame) };
}

export interface RRGameHit extends RestReturn {
  game: string;
  date: string;
  opp: string;
  home: boolean;
}

export interface RRRow {
  id: number;
  name: string;
  /** Family name (falls back to the full name). */
  short: string;
  team: string;
  /** Close games he played for this team. */
  close: number;
  /** Of those, games where he rested and returned. */
  hits: number;
  share: number;
  /** Medians over the hits, clock seconds. */
  sit: number;
  back: number;
  rest: number;
  /** Is he one of his team's main players? */
  main: boolean;
  /** Minutes per game (seconds) for this team over the set. */
  mpg: number;
  /** The games it happened in, newest first. */
  games: RRGameHit[];
}

export interface RROpts {
  set?: GameSet;
  /** Only this team's players; null = every team. */
  team?: string | null;
  /** Everyone, not only the main players. */
  all?: boolean;
}

/** Every player-team with at least one rest-and-return game, by most games, then share, then name. */
export function rrRows(file: RRFile, o: RROpts = {}): RRRow[] {
  const games = file.games.filter((g) => inSet(g[0], o.set ?? 'regular'));
  const acc = new Map<string, { id: number; team: string; gp: number; sec: number; close: number; hits: RRGameHit[] }>();
  for (const [id, date, away, home, close, players] of games) {
    for (const [pid, side, sec, q4] of players) {
      const team = side ? home : away;
      const key = `${team}-${pid}`;
      const a = acc.get(key) ?? { id: pid, team, gp: 0, sec: 0, close: 0, hits: [] };
      a.gp++;
      a.sec += sec;
      if (close) {
        a.close++;
        const rr = restAndReturn(q4 ?? []);
        if (rr) a.hits.push({ ...rr, game: id, date, opp: side ? away : home, home: side === 1 });
      }
      acc.set(key, a);
    }
  }
  // Main players: top N per team by minutes per game.
  const main = new Set<string>();
  const byTeam = new Map<string, { key: string; mpg: number }[]>();
  for (const [key, a] of acc) byTeam.set(a.team, [...(byTeam.get(a.team) ?? []), { key, mpg: a.sec / a.gp }]);
  for (const list of byTeam.values()) list.sort((x, y) => y.mpg - x.mpg || x.key.localeCompare(y.key)).slice(0, RR.topPerTeam).forEach((x) => main.add(x.key));
  const rows: RRRow[] = [];
  for (const [key, a] of acc) {
    if (!a.hits.length) continue;
    if (o.team && a.team !== o.team) continue;
    const isMain = main.has(key);
    if (!o.all && !isMain) continue;
    const hits = [...a.hits].sort((x, y) => y.date.localeCompare(x.date) || y.game.localeCompare(x.game));
    rows.push({
      id: a.id,
      name: file.names[a.id] ?? String(a.id),
      short: file.last?.[a.id] ?? file.names[a.id] ?? String(a.id),
      team: a.team,
      close: a.close,
      hits: hits.length,
      share: hits.length / a.close,
      sit: median(hits.map((h) => h.sit)),
      back: median(hits.map((h) => h.back)),
      rest: median(hits.map((h) => h.rest)),
      main: isMain,
      mpg: a.sec / a.gp,
      games: hits,
    });
  }
  return sortRows(rows, 'hits', false);
}

export type RRSort = 'hits' | 'name' | 'team' | 'sit' | 'back' | 'rest';
export const RR_SORTS: RRSort[] = ['hits', 'name', 'team', 'sit', 'back', 'rest'];

/** Sort by a column; `flip` turns its usual direction round. Usual: most games, A→Z, earliest sit (most clock left),
 * earliest return, longest rest. Ties: most games, then share, then name. */
export function sortRows(rows: RRRow[], by: RRSort, flip: boolean): RRRow[] {
  const tie = (a: RRRow, b: RRRow) => b.hits - a.hits || b.share - a.share || a.name.localeCompare(b.name) || a.team.localeCompare(b.team);
  const key: Record<RRSort, (a: RRRow, b: RRRow) => number> = {
    hits: (a, b) => b.hits - a.hits || b.share - a.share,
    name: (a, b) => a.name.localeCompare(b.name),
    team: (a, b) => a.team.localeCompare(b.team),
    sit: (a, b) => b.sit - a.sit,
    back: (a, b) => b.back - a.back,
    rest: (a, b) => b.rest - a.rest,
  };
  const s = flip ? -1 : 1;
  return [...rows].sort((a, b) => s * key[by](a, b) || tie(a, b));
}

/** Player page line: his count with this team over the set (the same row the league page shows), or null when he
 * played no close game. `row` is absent when it never happened. */
export function playerRR(games: Game[], player: number, team: string, set: GameSet = 'regular'): { close: number; hits: number; main: boolean } | null {
  const file = buildRRFile(games.filter((g) => g.home.tri === team || g.away.tri === team));
  const row = rrRows(file, { set, team, all: true }).find((r) => r.id === player);
  if (row) return { close: row.close, hits: row.hits, main: row.main };
  let close = 0;
  for (const [id, , away, home, c, players] of file.games) {
    if (!c || !inSet(id, set)) continue;
    if (players.some(([pid, side]) => pid === player && (side ? home : away) === team)) close++;
  }
  return close ? { close, hits: 0, main: false } : null;
}
