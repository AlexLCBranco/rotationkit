// RK-39: a player's averages over the games of a selection he played; a game he did not play is left out.

import { describe, expect, it } from 'vitest';
import { oneDecimal, playerAverages } from '../src/domain/playerLine.ts';
import type { Game, PlayerGame } from '../src/domain/types.ts';

const pg = (over: Partial<PlayerGame>): PlayerGame => ({
  id: 7, name: 'A Player', team: 'SAS', starter: true, played: true, min: 0, pts: 0, reb: 0, ast: 0, pf: 0, pm: 0, stints: [], ...over,
});
const game = (id: string, p: PlayerGame): Game => ({ id, date: '2026-11-01', players: [p] }) as unknown as Game;

describe('playerAverages (RK-39)', () => {
  const games = [
    game('1', pg({ pts: 16, reb: 5, ast: 7, stints: [[0, 600, 0], [800, 2000, 0]] })), // 30:00
    game('2', pg({ pts: 10, reb: 4, ast: 6, stints: [[0, 1800, 0]] })), // 30:00
    game('3', pg({ played: false, pts: 0, reb: 0, ast: 0, stints: [] })), // did not play: left out
    game('4', pg({ pts: 17, reb: 6, ast: 7, stints: [[0, 2400, 0]] })), // 40:00
  ];
  it('averages over the 3 games he played', () => {
    const a = playerAverages(games, 7, 'SAS')!;
    expect(a.games).toBe(3);
    expect(a.min).toBeCloseTo((1800 + 1800 + 2400) / 3);
    expect(oneDecimal(a.pts)).toBe('14.3');
    expect(oneDecimal(a.reb)).toBe('5.0');
    expect(oneDecimal(a.ast)).toBe('6.7');
  });
  it('another team, or no game played: nothing', () => {
    expect(playerAverages(games, 7, 'LAL')).toBeNull();
    expect(playerAverages([games[2]!], 7, 'SAS')).toBeNull();
  });
});
