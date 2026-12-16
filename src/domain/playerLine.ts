// RK-39: a player's averages over the games of a selection he played: minutes (from his stints, as the minutes chart),
// points, rebounds and assists (box score). A game he did not play is left out of the count.

import type { Game } from './types.ts';
import type { GameMark } from './missedGames.ts';
import { dnpLabel } from '../app/dnp.ts';

export interface PlayerAverages {
  /** Games he played (in the box score, on court at least once). */
  games: number;
  /** Seconds per game. */
  min: number;
  pts: number;
  reb: number;
  ast: number;
}

export function playerAverages(games: Game[], player: number, team: string): PlayerAverages | null {
  const played = games.flatMap((g) => {
    const p = g.players.find((x) => x.id === player && x.team === team);
    return p && p.played && p.stints.length > 0 ? [p] : [];
  });
  const n = played.length;
  if (!n) return null;
  const avg = (f: (p: (typeof played)[number]) => number) => played.reduce((x, p) => x + f(p), 0) / n;
  return { games: n, min: avg((p) => p.stints.reduce((x, [s, e]) => x + e - s, 0)), pts: avg((p) => p.pts), reb: avg((p) => p.reb), ast: avg((p) => p.ast) };
}

/** One decimal: 14.3, 5.0. */
export const oneDecimal = (x: number) => x.toFixed(1);

/** The column heads' hover text, in plain words. */
export const STAT_TITLES = {
  PTS: 'PTS: points he scored in this game',
  REB: 'REB: rebounds he grabbed in this game (missed shots he caught)',
  AST: 'AST: assists in this game (passes that led straight to a basket by a team-mate)',
} as const;

/** RK-43: one row of the player page's game table (right column): a game he played (MIN = the box score's, as his row), or a grey row with the reason. */
export type LogRow =
  | { kind: 'played'; game: Game; opp: string; home: boolean; won: boolean; min: number; pts: number; reb: number; ast: number }
  | { kind: 'missed'; game: Game; opp: string; home: boolean; won: boolean; reason: string };

/**
 * RK-43: the table's rows, one per game of the selection, in the order of `marks` (newest first). A game he missed
 * gets its reason in the game page's DNP words; with no reason in the data, the squares' words ("out", "not with the team").
 */
export function playerLogRows(marks: GameMark[], player: number, team: string): LogRow[] {
  return marks.map((m) => {
    const g = m.game;
    const [own, their] = m.home ? [g.home.score, g.away.score] : [g.away.score, g.home.score];
    const base = { game: g, opp: m.opp, home: m.home, won: own > their };
    const p = g.players.find((x) => x.id === player && x.team === team);
    if (m.status === 'played' && p) return { kind: 'played', ...base, min: p.min, pts: p.pts, reb: p.reb, ast: p.ast };
    const inact = g.inactive?.find((x) => x.id === player && x.team === team);
    const label = p ? dnpLabel(p.reason, p.reasonDetail) : inact ? dnpLabel(inact.reason, inact.reasonDetail, true) : null;
    const reason = label
      ? `${label.tag}${label.detail ? `: ${label.detail}` : ''}`
      : m.status === 'not-with-team'
        ? 'Not with the team'
        : `Did not play · out${m.estimated ? ' (estimated)' : ''}`;
    return { kind: 'missed', ...base, reason };
  });
}
