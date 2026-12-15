// RK-21: missed games are shown, never hidden inside an average.
// Per player and game: played / did not play (in the box score) / out (not in the box score) / not with the team.
// Plus a short tag next to his name: "out last 2" (missed the team's latest games, still out) or "back 1 game"
// (his first games after missing 2 or more). The data has no reason for an absence we can trust everywhere, so the
// words are only "out" and "did not play"; a reason is never guessed.

import { availabilityFor, type AppearanceIndex } from './availability.ts';
import { MISSED_TAG } from './config.ts';
import type { Game } from './types.ts';
import { formatMin, shortDate } from '../app/labels.ts';

export type GameMarkStatus = 'played' | 'dnp' | 'out' | 'not-with-team';

export interface GameMark {
  game: Game;
  status: GameMarkStatus;
  /** Opponent tricode and whether this team was at home. */
  opp: string;
  home: boolean;
  /** Seconds he played (0 unless played). */
  seconds: number;
  /** "out" decided by the appearance rule (no official list for that game). */
  estimated: boolean;
}

/** Played = in the box score with at least one stint (the same rule as the averages' games-played count). */
export function gameMark(g: Game, team: string, player: number, idx: AppearanceIndex): GameMark {
  const home = g.home.tri === team;
  const base = { game: g, opp: home ? g.away.tri : g.home.tri, home };
  const p = g.players.find((x) => x.id === player && x.team === team);
  if (p?.played && p.stints.length) {
    return { ...base, status: 'played', seconds: p.stints.reduce((x, [s, e]) => x + Math.max(0, e - s), 0), estimated: false };
  }
  if (p) return { ...base, status: 'dnp', seconds: 0, estimated: false };
  const a = availabilityFor(idx, g, team, player, true);
  const status: GameMarkStatus = a.status === 'out' ? 'out' : a.status === 'not-with-team' ? 'not-with-team' : 'dnp';
  return { ...base, status, seconds: 0, estimated: status === 'out' && a.source === 'rule' };
}

/** One mark per game, in the order given (the views pass the sample newest first). */
export const gameMarks = (games: Game[], team: string, player: number, idx: AppearanceIndex) => games.map((g) => gameMark(g, team, player, idx));

export type MissedTag = { kind: 'out'; n: number; text: string; title: string } | { kind: 'back'; n: number; text: string; title: string };

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

/**
 * The tag for his name, from ALL of the team's games of the season (oldest first; not the filtered sample: "still out"
 * is about the team's latest games). Games when he was not with the team end the look-back (a player traded in is
 * not "out" for the games before he came).
 */
export function missedTag(teamGames: Game[], team: string, player: number, idx: AppearanceIndex, cfg = MISSED_TAG): MissedTag | null {
  const marks: GameMark[] = [];
  for (let i = teamGames.length - 1; i >= 0; i--) {
    const m = gameMark(teamGames[i]!, team, player, idx);
    if (m.status === 'not-with-team') break;
    marks.push(m);
  }
  // marks: newest first, only games he was with the team.
  const missedRun = (from: number) => {
    let n = 0;
    while (from + n < marks.length && marks[from + n]!.status !== 'played') n++;
    return n;
  };
  if (!marks.length) return null;
  const dates = (ms: GameMark[]) => ms.map((m) => shortDate(m.game.date)).reverse().join(', ');
  if (marks[0]!.status !== 'played') {
    const n = missedRun(0);
    const run = marks.slice(0, n);
    const anyOut = run.some((m) => m.status === 'out');
    const word = anyOut ? 'out' : 'did not play';
    return {
      kind: 'out',
      n,
      text: `${word} last ${n}`,
      title: `${anyOut ? 'Out for' : 'Did not play in'} the team's last ${plural(n, 'game')} (${dates(run)}). He has not played since.`,
    };
  }
  let back = 0;
  while (back < marks.length && marks[back]!.status === 'played') back++;
  const missed = missedRun(back);
  if (back > cfg.backMaxGames || missed < cfg.backAfterMissed) return null;
  return {
    kind: 'back',
    n: back,
    text: `back ${plural(back, 'game')}`,
    title: `Back: he has played the team's last ${plural(back, 'game')}, after missing ${missed} in a row (${dates(marks.slice(back, back + missed))}).`,
  };
}


/** Hover / tap text of one square: date, opponent, what happened. */
export function markTitle(m: GameMark): string {
  const head = `${shortDate(m.game.date)} ${m.home ? 'vs' : '@'} ${m.opp}`;
  const what =
    m.status === 'played'
      ? `played ${formatMin(m.seconds)}`
      : m.status === 'dnp'
        ? 'did not play'
        : m.status === 'out'
          ? `out${m.estimated ? ' (estimated)' : ''}`
          : 'not with the team then';
  return `${head} · ${what}`;
}

/** Plain-word name of a status (legend, player page rows). */
export const STATUS_WORDS: Record<GameMarkStatus, string> = {
  played: 'played',
  dnp: 'did not play',
  out: 'out',
  'not-with-team': 'not with the team',
};
