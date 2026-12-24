// RK-47: a game that was played but is not loaded yet, on a fixture clock. ORL's schedule as of Dec 16, 2026
// (before ORL–CLE, tip 2026-12-17T00:00Z); our data ends with ORL–PHI on Dec 14.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { missingGames } from '../src/app/notLoaded.ts';
import { missingFrom, newerThanLast, notInNumbers, playedNotLoaded } from '../src/domain/notLoaded.ts';
import { nextGame } from '../src/domain/nextGame.ts';
import type { Filters } from '../src/domain/patterns.ts';
import { restForTeam } from '../src/domain/rest.ts';
import type { Game, ScheduleEntry } from '../src/domain/types.ts';

const schedule = JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures', 'schedule-2026-27-ORL.json'), 'utf8')) as ScheduleEntry[];
const CLE = '0022600372';
const loaded = new Set(schedule.filter((e) => e.date <= '2026-12-14').map((e) => e.id));
const tip = Date.parse('2026-12-17T00:00:00Z');
const at = (hours: number) => tip + hours * 3_600_000;
const ids = (xs: ScheduleEntry[]) => xs.map((e) => e.id);

describe('playedNotLoaded', () => {
  it('3 h after the start: still upcoming; exactly 4 h: still; 5 h and no data: played, not loaded', () => {
    expect(ids(playedNotLoaded(schedule, loaded, at(3)))).toEqual([]);
    expect(ids(playedNotLoaded(schedule, loaded, at(4)))).toEqual([]);
    expect(ids(playedNotLoaded(schedule, loaded, at(5)))).toEqual([CLE]);
  });
  it('goes away by itself when the data arrives', () => {
    expect(playedNotLoaded(schedule, new Set([...loaded, CLE]), at(5))).toEqual([]);
  });
  it('whatever the schedule says of it: "live" or "final" without data is the same', () => {
    for (const status of ['live', 'final'] as const) expect(ids(playedNotLoaded(schedule.map((e) => (e.id === CLE ? { ...e, status } : e)), loaded, at(5)))).toEqual([CLE]);
  });
  it('no start time: nothing is claimed; preseason never counts', () => {
    const e = schedule.find((x) => x.id === CLE)!;
    const { tip: _, ...noTip } = e;
    expect(playedNotLoaded([noTip, { ...e, id: '0012600372' }], loaded, at(500))).toEqual([]);
  });
  it('the public site never has any', () => expect(missingGames(schedule, new Set())).toEqual([]));
});

describe('missingFrom: only games the selection would hold', () => {
  const missing = playedNotLoaded(schedule, loaded, at(5)); // ORL at home, one day of rest
  const rest = restForTeam(schedule, 'ORL');
  const games = schedule.filter((e) => loaded.has(e.id)).map((e) => ({ id: e.id, date: e.date }) as Game);
  const count = (f: Partial<Filters>, team = 'ORL') => missingFrom({ team, games, filters: { window: 'season', venue: 'all', blowout: true, ...f } as Filters }, missing, rest).length;
  it('season, last 5, home, rested: counted; away, back-to-back, postseason, another team: not', () => {
    expect([count({}), count({ window: 5 }), count({ venue: 'home' }), count({ rest: 'rested' })]).toEqual([1, 1, 1, 1]);
    expect([count({ venue: 'away' }), count({ rest: 'b2b' }), count({ set: 'post' }), count({}, 'BOS')]).toEqual([0, 0, 0, 0]);
  });
  it('an old missing game outside "last 5" is not counted', () => {
    const old = [{ ...missing[0]!, date: '2026-10-22' }];
    const sel = (window: 5 | 'season') => ({ team: 'ORL', games: games.slice(-5), filters: { window, venue: 'all', blowout: true } as Filters });
    expect(missingFrom(sel(5), old, rest)).toEqual([]);
    expect(missingFrom(sel('season'), old, rest)).toHaveLength(1);
  });
  it('words', () => expect([notInNumbers(1), notInNumbers(2)]).toEqual(['1 played game not in these numbers yet', '2 played games not in these numbers yet']));
});

describe('the "Next game" box', () => {
  const missing = playedNotLoaded(schedule, loaded, at(5));
  it('the missing game is the last game when newer than the last one we have', () => {
    expect(newerThanLast(missing, { date: '2026-12-14', id: '0022600357' })?.id).toBe(CLE);
    expect(newerThanLast(missing, null)?.id).toBe(CLE);
    expect(newerThanLast(missing, { date: '2026-12-18', id: '0022600388' })).toBeNull();
    expect(newerThanLast([], null)).toBeNull();
  });
  it('and never the next one, also on its own day', () => {
    expect(nextGame(schedule, 'ORL', loaded, '2026-12-16')?.id).toBe(CLE);
    expect(nextGame(schedule, 'ORL', new Set([...loaded, ...ids(missing)]), '2026-12-16')?.id).toBe('0022600388');
  });
});
