// RK-44: the "Next game" box: the team's next game from a frozen copy of the 2026-27 schedule, and who missed its last game.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { missedLastGame, nextGame, nextGameWords } from '../src/domain/nextGame.ts';
import { playerSideWidth, SIDE } from '../src/domain/sideColumn.ts';
import { localDay, localTime } from '../src/app/labels.ts';
import type { Game, ScheduleEntry } from '../src/domain/types.ts';

const root = join(import.meta.dirname, '..', 'data', '2026-27');
// A frozen copy of ORL's schedule as it was on Dec 16, 2026 (before ORL–CLE): the live schedule.json marks games
// final as they are played, so these 'next game' cases would stop being true the night after they were written.
const schedule = JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures', 'schedule-2026-27-ORL.json'), 'utf8')) as ScheduleEntry[];
const game = (id: string) => JSON.parse(readFileSync(join(root, 'games', `${id}.json`), 'utf8')) as Game;
const played = new Set(['0022600357']);

describe('nextGame (RK-44): ORL, 2026-27 schedule', () => {
  it('mid-season: the day after ORL 133–101 PHI (Dec 14) the next game is Dec 16 vs CLE, at home', () => {
    expect(nextGame(schedule, 'ORL', played, '2026-12-15')).toMatchObject({ id: '0022600372', date: '2026-12-16', opp: 'CLE', home: true, live: false, tip: '2026-12-17T00:00:00Z' });
  });
  it('a game today not played yet is the next game', () => {
    expect(nextGame(schedule, 'ORL', played, '2026-12-16')?.id).toBe('0022600372');
  });
  it('once that game is in our data, the next one: Dec 18 @ BKN', () => {
    expect(nextGame(schedule, 'ORL', new Set([...played, '0022600372']), '2026-12-16')).toMatchObject({ id: '0022600388', opp: 'BKN', home: false });
  });
  it('the back-to-back mark: Dec 18 @ BKN then Dec 19 @ ATL', () => {
    const later = new Set([...played, '0022600372']);
    expect(nextGame(schedule, 'ORL', later, '2026-12-17')?.tags).toMatchObject({ b2b1: true, b2b2: false });
    expect(nextGame(schedule, 'ORL', new Set([...later, '0022600388']), '2026-12-19')?.tags).toMatchObject({ b2b1: false, b2b2: true });
  });
  it('the last day of the schedule: Apr 11 @ MIA, then nothing', () => {
    expect(nextGame(schedule, 'ORL', played, '2027-04-11')).toMatchObject({ id: '0022601189', opp: 'MIA', home: false });
    expect(nextGame(schedule, 'ORL', new Set([...played, '0022601189']), '2027-04-11')).toBeNull();
    expect(nextGame(schedule, 'ORL', played, '2027-04-12')).toBeNull();
  });
  it('a finished game is never next; no schedule: none', () => {
    expect(nextGame(schedule, 'ORL', new Set(), '2026-12-14')?.id).toBe('0022600372');
    expect(nextGame([], 'ORL', played, '2026-12-15')).toBeNull();
  });
});

describe('nextGameWords (RK-52): when, in his own time', () => {
  const g = { id: '1', date: '2026-12-27', tip: '2026-12-28T01:00:00Z', opp: 'CHA', home: true, live: false, tags: undefined };
  const ny = 'America/New_York';
  const at = (iso: string, x: Partial<typeof g> = {}, tz = ny) => nextGameWords({ ...g, ...x }, new Date(iso), tz);
  it('tonight, today, tomorrow, later', () => {
    expect(at('2026-12-27T15:00:00Z')).toBe('tonight 8:00 PM');
    expect(at('2026-12-27T15:00:00Z', { tip: '2026-12-27T18:00:00Z' })).toBe('today 1:00 PM');
    expect(at('2026-12-27T04:59:00Z')).toBe('tomorrow 8:00 PM'); // still Dec 26 in New York
    expect(at('2026-12-24T15:00:00Z')).toBe('Sun, Dec 27 8:00 PM');
    expect(at('2026-12-31T15:00:00Z', { tip: '2027-01-02T00:00:00Z' })).toBe('tomorrow 7:00 PM'); // over a month and a year
  });
  it('his time, not the arena\'s: 8:00 PM in New York is after midnight in Lisbon', () => {
    expect(at('2026-12-27T15:00:00Z', {}, 'Europe/Lisbon')).toBe('tomorrow 1:00 AM');
  });
  it('no start time yet: the day only; being played: says so', () => {
    const { tip: _, ...noTip } = g;
    expect(nextGameWords(noTip, new Date('2026-12-26T15:00:00Z'), ny)).toBe('tomorrow, time not set yet,');
    expect(at('2026-12-28T02:00:00Z', { live: true })).toBe('playing now');
  });
});

describe('missedLastGame (RK-44): ORL 133–101 PHI, Dec 14, 2026', () => {
  const g = game('0022600357');
  const older = { ...g, id: '0022600300', date: '2026-12-01', players: [], inactive: [] };
  const m = missedLastGame([older, g], 'ORL', '2026-27')!;
  it('the latest game, and every ORL player who did not play, with the box score reason', () => {
    expect([m.game.id, m.home, m.opp]).toEqual(['0022600357', true, 'PHI']);
    expect(m.out.map((p) => p.name).sort()).toEqual(['Franz Wagner', 'Izaiyah Nelson', 'Jonathan Isaac', 'Noah Penda', 'Paolo Banchero']);
    expect(m.out.find((p) => p.name === 'Franz Wagner')).toMatchObject({ tag: 'OUT – injury/illness', detail: 'Left Ankle Sprain' });
  });
  it('the other team: its own list', () => {
    const phi = missedLastGame([g], 'PHI', '2026-27')!;
    expect(phi.home).toBe(false);
    expect(phi.out.every((p) => !m.out.some((o) => o.id === p.id))).toBe(true);
  });
  it('no game: nothing', () => {
    expect(missedLastGame([g], 'ORL', '2025-26')).toBeNull();
  });
});

describe('labels (RK-44): tip-off in the visitor’s time zone', () => {
  it('7 pm in New York, 4 pm in Los Angeles, the next day in Lisbon', () => {
    expect([localDay('2026-12-17T00:00:00Z', 'America/New_York'), localTime('2026-12-17T00:00:00Z', 'America/New_York')]).toEqual(['Wed · Dec 16, 2026', '7:00 PM']);
    expect(localTime('2026-12-17T00:00:00Z', 'America/Los_Angeles')).toBe('4:00 PM');
    expect([localDay('2026-12-17T00:00:00Z', 'Europe/Lisbon'), localTime('2026-12-17T00:00:00Z', 'Europe/Lisbon')]).toEqual(['Thu · Dec 17, 2026', '12:00 AM']);
  });
});

describe('playerSideWidth (RK-44)', () => {
  it('never on a phone or at 1,280 px; at 1,920 px the full width', () => {
    expect(playerSideWidth(1920, true)).toBeNull();
    expect(playerSideWidth(1280, false)).toBeNull();
    expect(playerSideWidth(1700, false)).toBeNull(); // 1700 − 32 − 1348 = 320 < 360
    expect(playerSideWidth(1920, false)).toBe(SIDE.maxWidth);
  });
});
