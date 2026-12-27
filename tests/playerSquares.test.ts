// RK-54 (private site): the squares name the reason a game was missed, from the NBA's own reason codes, never a guess.

import { describe, expect, it } from 'vitest';
import { playerSquare, SQUARE_WORDS } from '../src/domain/playerSquares.ts';
import type { GameMark } from '../src/domain/missedGames.ts';
import type { Game, PlayerGame } from '../src/domain/types.ts';

const HIM = 7;
const mark = (status: GameMark['status'], reason?: string, reasonDetail?: string, list: 'box' | 'inactive' = 'box', seconds = 0): GameMark => {
  const p = { id: HIM, name: 'P7', team: 'AAA', starter: false, played: status === 'played', min: seconds, pts: 0, reb: 0, ast: 0, pf: 0, pm: 0, stints: [], ...(reason ? { reason } : {}), ...(reasonDetail ? { reasonDetail } : {}) } as PlayerGame;
  const { id, name, team } = p;
  const game = {
    id: '0022600001', date: '2026-12-18', periods: 4,
    players: status !== 'not-with-team' && list === 'box' ? [p] : [],
    inactive: list === 'inactive' ? [{ id, name, team, ...(reason ? { reason } : {}), ...(reasonDetail ? { reasonDetail } : {}) }] : [],
  } as unknown as Game;
  return { game, status, home: true, opp: 'LAC', seconds } as GameMark;
};
const look = (m: GameMark) => playerSquare(m, HIM, 'AAA').look;

describe('playerSquare', () => {
  it('played: his minutes', () => {
    expect(playerSquare(mark('played', undefined, undefined, 'box', 2076), HIM, 'AAA')).toEqual({ id: '0022600001', look: 'played', text: 'Dec 18 vs LAC · played 34:36' });
  });
  it("coach's decision or no reason given: healthy, not used", () => {
    expect(look(mark('dnp', 'DNP_COACH'))).toBe('unused');
    expect(look(mark('dnp'))).toBe('unused');
    expect(playerSquare(mark('dnp'), HIM, 'AAA').text).toContain('(no reason given)');
  });
  it('injury and every other reason: injured or away, with the site\'s own words', () => {
    const s = playerSquare(mark('out', 'INACTIVE_INJURY', 'Bilateral Hamstring; Soreness', 'inactive'), HIM, 'AAA');
    expect(s.look).toBe('away');
    expect(s.text).toMatch(/^Dec 18 vs LAC · OUT.*Hamstring/);
    expect(look(mark('out', 'INACTIVE_GLEAGUE_TWOWAY', undefined, 'inactive'))).toBe('away');
  });
  it('not on the team then: said so', () => {
    expect(look(mark('not-with-team'))).toBe('not-with-team');
  });
  it('the legend never says "did not play" or "out"', () => {
    expect(SQUARE_WORDS.map(([, w]) => w)).toEqual(['played', 'healthy, not used', 'injured or away']);
  });
});
