// RK-68 (private site only): the game so far, from the NBA's box score and play-by-play, by the same code as the
// finished games. Runs in the server function only; what the pages need is in liveWords.ts.

import type { LiveAnswer } from './liveWords.ts';
import { normalizeGame } from './normalize.ts';
import type { RawBoxscore, RawPlayByPlay } from './raw.ts';
import { parseIsoDuration, periodEnd, periodStart, r1 } from './time.ts';

/** The game's clock in the feed (the box score and the play-by-play are two files: the later of the two). */
export function feedClock(box: RawBoxscore, pbp: RawPlayByPlay): { t: number; period: number } {
  const at = (period: number, clock: string | undefined) => ({ period, t: r1(Math.max(periodStart(period), periodEnd(period) - parseIsoDuration(clock))) });
  const seen = pbp.game.actions.filter((a) => a.period > 0).map((a) => at(a.period, a.clock));
  if (box.game.period > 0) seen.push(at(box.game.period, box.game.gameClock));
  return seen.reduce((x, y) => (y.period > x.period || (y.period === x.period && y.t > x.t) ? y : x), { period: 1, t: 0 });
}

export function liveAnswer(box: RawBoxscore, pbp: RawPlayByPlay | null): LiveAnswer {
  if (box.game.gameStatus <= 1 || !pbp) return { state: 'soon' };
  const raw = { boxscore: box, playbyplay: pbp };
  if (box.game.gameStatus === 3) return { state: 'final', game: normalizeGame(raw) };
  return { state: 'live', game: normalizeGame(raw, feedClock(box, pbp)) };
}
