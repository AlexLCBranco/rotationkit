// RK-69: the line between the two halves of a comparison: minutes, and only the quarters that differ, in plain words.

import { describe, expect, it } from 'vitest';
import { differences, gameSide, usualSide, wayWords, type CompareSide } from '../src/domain/compare.ts';
import { DEFAULT_FILTERS, selectGames } from '../src/domain/patterns.ts';
import { quarterBoxes } from '../src/domain/quarterPatterns.ts';
import type { Game, Stint } from '../src/domain/types.ts';
import { fixtureIds, loadFixtureGame } from './fixtures.ts';

const at = (q: number, clock: string) => {
  const [m, s] = clock.split(':').map(Number) as [number, number];
  return q * 720 - m * 60 - s;
};
const on = (q: number, ...clocks: string[]): Stint[] => Array.from({ length: clocks.length / 2 }, (_, i) => [at(q, clocks[2 * i]!), at(q, clocks[2 * i + 1]!), 0]);
const team = (tri: string) => ({ id: 0, tri, name: tri, city: tri, score: 100 });
let seq = 0;
const game = (stints: Stint[], margin: Game['margin'] = [[0, 0]]): Game => ({
  id: `00225${String(++seq).padStart(5, '0')}`, date: `2026-01-${String(seq).padStart(2, '0')}`, home: team('AAA'), away: team('BBB'), periods: 4,
  players: [{ id: 7, name: 'P7', team: 'AAA', starter: false, played: true, min: 0, pts: 0, reb: 0, ast: 0, pf: 0, pm: 0, stints }],
  inactive: [], inactiveSource: 'box', margin, score: [[0, 0, 0]], orphanFouls: [],
});
const usual = (min: number, games: Game[]) => usualSide(min, quarterBoxes(selectGames(games, '2025-26', 'AAA', { ...DEFAULT_FILTERS, blowout: false }), 7));
const times = (n: number, stints: Stint[]) => Array.from({ length: n }, () => game(stints));

const BASE = [...on(1, '12:00', '4:30'), ...on(2, '8:00', '0:00'), ...on(3, '12:00', '0:00')];
const REST = times(4, [...BASE, ...on(4, '12:00', '7:10')]);

describe('the differences line', () => {
  it("one game against his usual: the owner's example, and quarters that are the same are left out", () => {
    const night = gameSide(game([...BASE, ...on(4, '12:00', '0:00')]), 7, 'AAA', false, 2282);
    expect(differences(night, usual(2076, REST), { with: 'game' })).toEqual(['Minutes: usually 34:36, that night 38:02 (3:26 more)', 'Q4: usually sits at 7:10, that night played all 12 minutes']);
  });
  it('two players by name, one player on top and below; clocks under 0:30 apart are the same', () => {
    const other = usual(1870, times(3, [...on(1, '12:00', '4:10'), ...on(2, '8:00', '0:00'), ...on(3, '12:00', '0:00'), ...on(4, '12:00', '7:00', '3:30', '0:00')]));
    expect(differences(usual(2076, REST), other, { with: 'player', names: ['Mitchell', 'Herro'] })).toEqual([
      'Minutes a game: Mitchell 34:36, Herro 31:10 (3:26 more for Mitchell)',
      'Q4: Mitchell usually sits at 7:10; Herro usually sits at 7:00, comes back at 3:30',
    ]);
    expect(differences(other, usual(2076, REST), { with: 'self' }, [4], '4th quarter')).toEqual([
      'Minutes in the 4th quarter a game: 31:10 on top, 34:36 below (3:26 more below)',
      'Q4: on top usually sits at 7:00, comes back at 3:30; below usually sits at 7:10',
    ]);
  });
  it('nothing different, too few games, no usual way', () => {
    const a = usual(2076, REST);
    expect(differences(a, a, { with: 'self' })).toEqual(['Minutes a game: 34:36 on top, 34:36 below (the same)', 'Every quarter is about the same']);
    expect(differences(a, usual(600, REST.slice(0, 2)), { with: 'self' }).at(-1)).toBe('Quarters: too few games to say (below: fewer than 3 games played)');
    expect(wayWords(null)).toBe('no usual way');
  });
  it('"usually" only for at least half of his games', () => {
    const some = [...times(3, on(4, '12:00', '7:10')), ...times(2, on(4, '8:00', '0:00')), ...times(2, on(4, '12:00', '0:00'))];
    expect(wayWords(usual(0, some).quarters![3]!)).toBe('most often sits at 7:10');
  });
  it('blowout time hidden: never says he played what he sat', () => {
    const blowout: Game['margin'] = [[0, 0], [at(4, '10:00'), 30]];
    const side = (s: Stint[]) => wayWords(gameSide(game(s, blowout), 7, 'AAA', true, 0).quarters![3]!);
    expect(side(on(4, '12:00', '5:00'))).toBe('played all of it before blowout time');
    expect(side(on(4, '4:00', '0:00'))).toBe('played it only in blowout time');
    expect(side(on(4, '12:00', '0:00'))).toBe('played all 12 minutes');
  });
  it('real games: "played all 12 minutes" and "did not play it" are true for everyone in the fixtures', () => {
    let seen = 0;
    for (const g of fixtureIds.map(loadFixtureGame))
      for (const p of g.players.filter((x) => x.played && x.stints.length)) {
        const side: CompareSide = gameSide(g, p.id, p.team, true, p.min);
        side.quarters!.forEach((w, i) => {
          const secs = p.stints.reduce((x, [a, b]) => x + Math.max(0, Math.min(b, (i + 1) * 720) - Math.max(a, i * 720)), 0);
          const words = wayWords(w);
          if (words === 'played all 12 minutes') (seen++, expect(secs).toBeGreaterThan(718));
          if (words === 'did not play it') (seen++, expect(secs).toBeLessThanOrEqual(1));
        });
      }
    expect(seen).toBeGreaterThan(100);
  });
});
