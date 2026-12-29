// RK-68: a finished fixture game as the NBA's feed would have shown it at an earlier moment: the plays up to there, and a
// box score with the minutes and the five on the court of that moment (both from the finished game).

import { normalizeGame } from '../src/domain/normalize.ts';
import type { RawBoxscore, RawPlayByPlay } from '../src/domain/raw.ts';
import { elapsedAt, parseIsoDuration, periodAt, periodEnd } from '../src/domain/time.ts';
import type { Game } from '../src/domain/types.ts';
import { loadRawFixture } from './fixtures.ts';

export const iso = (sec: number) => `PT${String(Math.floor(sec / 60)).padStart(2, '0')}M${(sec % 60).toFixed(2).padStart(5, '0')}S`;

export function cutAt(id: string, t: number): { box: RawBoxscore; pbp: RawPlayByPlay; done: Game } {
  const raw = structuredClone(loadRawFixture(id));
  const done = normalizeGame(loadRawFixture(id));
  const period = periodAt(t);
  const box = raw.boxscore;
  Object.assign(box.game, { gameStatus: 2, period, gameClock: iso(periodEnd(period) - t) });
  for (const team of [box.game.homeTeam, box.game.awayTeam])
    for (const p of team.players) {
      const st = done.players.find((x) => x.id === p.personId)?.stints ?? [];
      const min = st.reduce((x, [s, e]) => x + Math.max(0, Math.min(e, t) - s), 0);
      p.statistics.minutes = iso(min);
      p.played = min > 0 ? '1' : '0';
      p.oncourt = st.some(([s, e]) => s < t && t <= e) ? '1' : '0';
    }
  const pbp = raw.playbyplay;
  pbp.game.actions = pbp.game.actions.filter((a) => a.period < period || (a.period === period && elapsedAt(a.period, parseIsoDuration(a.clock)) <= t));
  return { box, pbp, done };
}

/** The finished game's stints up to `t`. */
export const upTo = (g: Game, t: number) =>
  Object.fromEntries(g.players.map((p) => [p.id, p.stints.filter(([s, e]) => s < t && e > s).map(([s, e]) => [s, Math.min(e, t)])] as const).filter(([, s]) => s.length));
