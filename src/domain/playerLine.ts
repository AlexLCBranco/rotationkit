// RK-39: a player's averages over the games of a selection he played: minutes (from his stints, as the minutes chart),
// points, rebounds and assists (box score). A game he did not play is left out of the count.

import type { Game } from './types.ts';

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
