// RK-36: the title line drawn at the top of a copied picture, so it can be read alone on the gauntlet's whiteboard.

import { longDate } from '../app/labels.ts';
import { REG_PERIODS } from './time.ts';
import { soFarClock } from './liveWords.ts';

export interface TitleGame {
  date: string;
  periods: number;
  /** RK-68: still being played: seconds so far. */
  soFar?: number;
  away: { tri: string; score: number };
  home: { tri: string; score: number };
}

/** "Final", "Final/OT", "Final/2OT". */
const final = (periods: number) => (periods > REG_PERIODS ? `Final/${periods === REG_PERIODS + 1 ? 'OT' : `${periods - REG_PERIODS}OT`}` : 'Final');

/** "MIL 103 @ MEM 136 · Dec 12, 2026 · Final"; `what` goes first ("Milwaukee Bucks rotation · MIL 103 @ …"). */
export function gameCopyTitle(g: TitleGame, what?: string): string {
  const line = `${g.away.tri} ${g.away.score} @ ${g.home.tri} ${g.home.score} · ${longDate(g.date)} · ${g.soFar === undefined ? final(g.periods) : `being played, ${soFarClock(g.soFar)}`}`;
  return what ? `${what} · ${line}` : line;
}

/** A player's chart: "Paolo Banchero · Orlando Magic · 2026-27 · 12 games, Oct 22 – Dec 14, 2026". */
export function playerCopyTitle(name: string, team: string, season: string, dates: readonly string[]): string {
  const sorted = [...dates].sort();
  const n = sorted.length;
  const span = n === 0 ? 'no games' : n === 1 ? `1 game, ${longDate(sorted[0]!)}` : `${n} games, ${longDate(sorted[0]!)} – ${longDate(sorted[n - 1]!)}`;
  return `${name} · ${team} · ${season} · ${span}`;
}
