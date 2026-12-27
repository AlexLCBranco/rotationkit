// RK-55: what he does in each quarter: every game in exactly one pattern, clocks from that pattern's games only.

import { describe, expect, it } from 'vitest';
import { DEFAULT_FILTERS, selectGames } from '../src/domain/patterns.ts';
import { boxesHelp, formatPick, otherGames, otherText, parsePick, pickedGames, pickedName, quarterBoxes, quarterPattern } from '../src/domain/quarterPatterns.ts';
import type { Game, Stint } from '../src/domain/types.ts';

/** Clock left in a quarter → seconds since tip-off. */
const at = (q: number, clock: string) => {
  const [m, s] = clock.split(':').map(Number) as [number, number];
  return q * 720 - m * 60 - s;
};
/** Stints of one quarter: on('12:00', '7:00') = from the start to 7:00 left. */
const on = (q: number, ...clocks: string[]): Stint[] => Array.from({ length: clocks.length / 2 }, (_, i) => [at(q, clocks[2 * i]!), at(q, clocks[2 * i + 1]!), 0]);

const side = (tri: string) => ({ id: 0, tri, name: tri, city: tri, score: 100 });
let seq = 0;
const game = (stints: Stint[] | null, margin: Game['margin'] = [[0, 0]]): Game => ({
  id: `00225${String(++seq).padStart(5, '0')}`, date: `2026-01-${String(seq).padStart(2, '0')}`, home: side('AAA'), away: side('BBB'), periods: 4,
  players: [{ id: 7, name: 'P7', team: 'AAA', starter: false, played: !!stints, min: 0, pts: 0, reb: 0, ast: 0, pf: 0, pm: 0, stints: stints ?? [] }],
  inactive: [], inactiveSource: 'box', margin, score: [[0, 0, 0]], orphanFouls: [],
});
const boxes = (games: Game[], blowout = false) => quarterBoxes(selectGames(games, '2025-26', 'AAA', { ...DEFAULT_FILTERS, blowout }), 7);
const said = (games: Game[], q = 1, blowout = false) => {
  const b = boxes(games, blowout)[q - 1]!;
  return { lines: b.lines.map((l) => `${l.words} · ${l.games.length}`), other: b.other.map((l) => `${l.words} · ${l.games.length}`) };
};
const times = (n: number, stints: Stint[], margin?: Game['margin']) => Array.from({ length: n }, () => game(stints, margin));

describe('quarterPattern: one pattern per quarter', () => {
  it.each([
    ['whole', on(4, '12:00', '0:00'), []],
    ['rest', on(4, '12:00', '7:00', '3:30', '0:00'), ['7:00', '3:30']],
    ['sits', on(4, '12:00', '5:00'), ['5:00']],
    ['enters', on(4, '8:00', '0:00'), ['8:00']],
    ['visit', on(4, '8:00', '3:00'), ['8:00', '3:00']],
    ['none', on(3, '12:00', '0:00'), []],
    ['other', on(4, '12:00', '9:00', '7:00', '5:00', '3:00', '0:00'), []], // two rests
    ['other', on(4, '12:00', '9:00', '7:00', '5:00'), []], // back, and out again
    ['other', on(4, '10:00', '8:00', '4:00', '0:00'), []], // in twice
  ] as const)('%s', (kind, stints, clocks) => {
    expect(quarterPattern(stints as Stint[], 4)).toEqual({ kind, at: clocks.map((c) => at(4, c)) });
  });
  it('a rest that ends exactly at 0:00 is no return', () => {
    const next: Stint[] = [[720, 1440, 0]];
    expect(quarterPattern([...on(1, '12:00', '5:00'), ...next], 1).kind).toBe('sits');
    expect(quarterPattern([...on(1, '12:00', '5:00'), [720, 720, 0], ...next], 1).kind).toBe('sits');
  });
  it('out and in at the same clock is one stretch', () => {
    expect(quarterPattern(on(2, '12:00', '6:00', '6:00', '0:00'), 2).kind).toBe('whole');
  });
  it('blowout time does not count: the quarter ends where it starts; a change in it is not seen', () => {
    const garbage: [number, number][] = [[at(4, '4:00'), 2880]];
    expect(quarterPattern(on(4, '12:00', '4:00'), 4).kind).toBe('sits');
    expect(quarterPattern(on(4, '12:00', '4:00'), 4, garbage).kind).toBe('whole');
    expect(quarterPattern(on(4, '12:00', '2:00'), 4, garbage).kind).toBe('whole');
    expect(quarterPattern(on(4, '12:00', '8:00', '3:00', '0:00'), 4, garbage)).toEqual({ kind: 'sits', at: [at(4, '8:00')] });
    expect(quarterPattern(on(4, '3:00', '0:00'), 4, garbage).kind).toBe('none');
    // the lead came down again: he played on either side of the time left out
    expect(quarterPattern(on(4, '12:00', '0:00'), 4, [[at(4, '5:00'), at(4, '3:00')]]).kind).toBe('whole');
  });
});

describe('quarterBoxes', () => {
  it('most games first, at most three lines of 3+ games, the rest is Other; the counts add up', () => {
    const games = [
      ...times(3, on(1, '12:00', '7:00', '3:30', '0:00')),
      ...times(5, on(1, '12:00', '5:00')),
      ...times(4, on(1, '8:00', '0:00')),
      ...times(3, on(1, '8:00', '3:00')),
      ...times(2, on(2, '12:00', '0:00')),
      game(null), // did not play at all: in no line
    ];
    const got = said(games);
    expect(got.lines).toEqual(['Starts, sits at 5:00 · 5', 'Comes in at 8:00, finishes · 4', 'Starts, rests 7:00 to 3:30, finishes · 3']);
    expect(got.other).toEqual(['Comes in at 8:00, sits at 3:00 · 3', 'Did not play it · 2']);
    for (const b of boxes(games)) {
      const all = [...b.lines.flatMap((l) => l.games), ...otherGames(b)];
      expect(b.of).toBe(17);
      expect(all).toHaveLength(17);
      expect(new Set(all).size).toBe(17);
    }
    expect(otherText(boxes(games)[0]!)).toBe('Comes in at 8:00, sits at 3:00 · 3 games\nDid not play it · 2 games');
    expect(boxes(games)[0]!.title).toBe('1st quarter, 17 games he played:\nStarts, sits at 5:00 · 5 games\nComes in at 8:00, finishes · 4 games\nStarts, rests 7:00 to 3:30, finishes · 3 games\nOther:\nComes in at 8:00, sits at 3:00 · 3 games\nDid not play it · 2 games');
  });
  it("the picture's case: he sits in some games and comes in in others: two lines, never one after the other", () => {
    expect(said([...times(3, on(4, '12:00', '7:00')), ...times(4, on(4, '7:00', '0:00'))], 4).lines).toEqual(['Comes in at 7:00, finishes · 4', 'Starts, sits at 7:00 · 3']);
  });
  it("medians over that pattern's games only, to 0:10", () => {
    const rest = [['7:03', '3:31'], ['6:40', '3:10'], ['8:20', '4:00']].map(([a, b]) => game(on(1, '12:00', a!, b!, '0:00')));
    expect(said([...rest, ...times(3, on(1, '12:00', '1:00'))]).lines).toEqual(['Starts, rests 7:00 to 3:30, finishes · 3', 'Starts, sits at 1:00 · 3']);
  });
  it('in and out more often is never a line of its own', () => {
    expect(said(times(4, on(1, '12:00', '9:00', '7:00', '5:00')))).toEqual({ lines: [], other: ['In and out more often · 4'] });
  });
  it('fewer than 3 games played: no lines', () => {
    expect(said(times(2, on(1, '12:00', '5:00'))).lines).toEqual([]);
    expect(boxes(times(2, on(1, '12:00', '5:00')))[0]!.title).toMatch(/^He played fewer than 3 games here/);
    expect(said(times(3, on(1, '12:00', '5:00'))).lines).toEqual(['Starts, sits at 5:00 · 3']);
  });
  it('blowout time hidden and shown', () => {
    const games = times(3, on(4, '12:00', '4:00'), [[0, 0], [2000, 30]]); // 30 up: blowout time from 6:00 left
    expect(said(games, 4, false).lines).toEqual(['Starts, sits at 4:00 · 3']);
    expect(said(games, 4, true).lines).toEqual(['Whole quarter · 3']);
    expect(boxesHelp(boxes(games, true), true)).toContain('Blowout time is hidden');
    expect(boxesHelp(boxes(games), false)).not.toContain('Blowout');
  });
});

describe('a picked line', () => {
  const rest = times(3, on(4, '12:00', '7:00', '3:30', '0:00'));
  const odd = times(2, on(4, '8:00', '3:00'));
  const b = boxes([...rest, ...odd]);
  const ids = (gs: Game[]) => new Set(gs.map((g) => g.id));
  it('means its games; "other" the rest; a pattern without a line still its own games', () => {
    expect(pickedGames(b, { period: 4, kind: 'rest' })).toEqual(ids(rest));
    expect(pickedGames(b, { period: 4, kind: 'other' })).toEqual(ids(odd));
    expect(pickedGames(b, { period: 4, kind: 'visit' })).toEqual(ids(odd));
    expect(pickedGames(b, { period: 4, kind: 'whole' }).size).toBe(0);
  });
  it('its name and its address', () => {
    expect(pickedName({ period: 4, kind: 'rest' })).toBe('Q4: starts, rests, finishes');
    expect(parsePick(formatPick({ period: 4, kind: 'rest' }))).toEqual({ period: 4, kind: 'rest' });
    for (const bad of [null, '', 'q5-rest', 'q4-nap', 'rest']) expect(parsePick(bad)).toBeUndefined();
  });
  it('the "?" has the clock sentence and his own example', () => {
    expect(boxesHelp(b, false)).toContain('"Starts, rests 7:00 to 3:30, finishes · 3 games" in Q4 (the 4th quarter) = in 3 games he started it, sat down with about 7:00 left, came back with about 3:30 left and was still playing at the end.');
  });
});
