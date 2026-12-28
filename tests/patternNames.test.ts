// RK-60: his own names for the patterns: the words of a named and an unnamed one, the list file, Leaders' third view.

import { beforeEach, expect, it, vi } from 'vitest';
import { addNames, changedNames, FIRST_NAMES, readNames } from '../src/app/patternNames.ts';
import { DEFAULT_FILTERS, type Selection } from '../src/domain/patterns.ts';
import { boxesHelp, pickedName, quarterBoxes } from '../src/domain/quarterPatterns.ts';
import type { Game } from '../src/domain/types.ts';

// four games: on 12:00 to 7:00 and 3:30 to 0:00 of Q1, all of Q2, Q3 until 4:40, none of Q4
const games = [1, 2, 3, 4].map((n) => ({ id: `002260000${n}`, periods: 4, players: [{ id: 7, team: 'MIA', played: true, stints: [[0, 300, 0], [510, 1440, 0], [1440, 1880, 0]] }] }) as unknown as Game);
const sel = { season: '2026-27', team: 'MIA', filters: { ...DEFAULT_FILTERS, blowout: false }, games, candidates: 4 } as unknown as Selection;

it('a named pattern: his name, then the clocks; its hover still has the plain words; an unnamed one stays plain', () => {
  const [q1, q2, q3] = quarterBoxes(sel, 7, { rest: 'Mitchell minutes', whole: ' ', sits: 'Early bird' });
  expect(q1!.lines[0]).toMatchObject({ words: 'Mitchell minutes · 7:00 to 3:30', plain: 'Starts, rests 7:00 to 3:30, finishes' });
  expect(q1!.title).toBe('1st quarter, 4 games he played:\nMitchell minutes · 7:00 to 3:30 · 4 games\n   = Starts, rests 7:00 to 3:30, finishes');
  expect(q2!.lines[0]!.words).toBe('Whole quarter');
  expect(q2!.lines[0]).not.toHaveProperty('plain');
  expect(q3!.lines[0]!.words).toBe('Early bird · 4:40');
  expect(boxesHelp([q1!], false)).toContain('"Mitchell minutes · 7:00 to 3:30 · 4 games" in Q1 (the 1st quarter) = in 4 games he started it, sat down with about 7:00 left');
  expect(pickedName({ period: 4, kind: 'rest' }, { rest: 'Mitchell minutes' })).toBe('Q4: Mitchell minutes');
  expect(pickedName({ period: 4, kind: 'rest' })).toBe('Q4: starts, rests, finishes');
  expect(quarterBoxes(sel, 7)[0]!.lines[0]!.words).toBe('Starts, rests 7:00 to 3:30, finishes');
});

it('one name from the start; an emptied one stays empty; nonsense is left out', () => {
  expect(readNames(null)).toEqual({ rest: 'Mitchell minutes' });
  expect(readNames({ rest: '', sits: 'Early bird', other: 'x', whole: 3 })).toEqual({ rest: '', sits: 'Early bird' });
  expect([changedNames(FIRST_NAMES), changedNames({ rest: '' }), changedNames({ ...FIRST_NAMES, sits: 'a', none: ' ' })]).toEqual([0, 1, 1]);
});

it('a file: its names come back, an empty one takes no name away', () => {
  expect(addNames(FIRST_NAMES, { rest: '', sits: 'Early bird' })).toEqual({ rest: '', sits: 'Early bird' });
  expect(addNames({ rest: 'Don', visit: 'Cameo' }, { rest: '', sits: 'Early bird' })).toEqual({ rest: 'Don', sits: 'Early bird', visit: 'Cameo' });
});

beforeEach(() => vi.resetModules());
it.each([[true, '4th quarter: Mitchell minutes'], [false, '4th quarter: rest and return']])("Leaders' third view (private: %s)", async (IS_PRIVATE, name) => {
  vi.doMock('../src/app/site.ts', async (real) => ({ ...(await real<object>()), IS_PRIVATE }));
  const { leadersHows } = await import('../src/app/nav.ts');
  expect(leadersHows()[2]![1]).toBe(name);
  vi.doUnmock('../src/app/site.ts');
});
