// RK-50: Leaders on one night (private site): the day's rows, "usually" with the same settings, ties, the address.

import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../src/app/site.ts', async (real) => ({ ...(await real<typeof import('../src/app/site.ts')>()), IS_PRIVATE: true }));

import { dayShort } from '../src/app/labels.ts';
import { HELP_SECTIONS, nightRule } from '../src/app/help.ts';
import { withSeason } from '../src/app/nav.ts';
import { format, parse } from '../src/app/route.ts';
import { tabRoute } from '../src/app/tabs.ts';
import { DEFAULT_FILTERS } from '../src/domain/patterns.ts';
import { buildQuartersFile, leaders, nightLeaders, USUAL_MIN_GAMES, type QGame, type QPlayer, type QuartersFile } from '../src/domain/leaders.ts';
import { slateDates } from '../src/domain/slate.ts';
import type { GameIndexEntry, ScheduleEntry } from '../src/domain/types.ts';
import { loadFixtureGame, fixtureIds } from './fixtures.ts';

const OPTS = { part: 'q4', ot: false, sort: 'min', noGarbage: true } as const;

describe('one day, hand-made', () => {
  const P = (id: number, side: 0 | 1, min: number[], pts: number[], gtMin?: number[], gtPts?: number[]) => (gtMin ? [id, side, min, pts, gtMin, gtPts] : [id, side, min, pts]) as QPlayer;
  // Player 1: three games; the last one has overtime and 2:00 of garbage time with 3 points. Player 2: two games.
  const games: QGame[] = [
    ['0020000001', '2026-01-01', 'AAA', 'BBB', [P(1, 0, [0, 0, 300, 400], [0, 0, 2, 4])]],
    ['0020000002', '2026-01-02', 'AAA', 'BBB', [P(1, 0, [0, 0, 300, 500], [0, 0, 2, 5]), P(2, 1, [0, 0, 0, 720], [0, 0, 0, 9])]],
    ['0020000003', '2026-01-03', 'CCC', 'AAA', [P(1, 1, [0, 0, 600, 720, 300], [0, 0, 7, 10, 6], [0, 0, 0, 120, 0], [0, 0, 0, 3, 0]), P(4, 0, [0, 0, 100, 600.4, 0], [0, 0, 1, 2, 0])]],
    ['0020000004', '2026-01-03', 'BBB', 'DDD', [P(2, 0, [0, 0, 720, 600], [0, 0, 8, 2]), P(5, 1, [0, 0, 0, 0], [0, 0, 0, 0])]],
  ];
  const file: QuartersFile = { names: { 1: ['Al One', 'A. One'], 2: ['Bo Two', 'B. Two'], 4: ['Di Four', 'D. Four'], 5: ['Ed Five', 'E. Five'] }, games };
  const day = (o: Partial<Parameters<typeof nightLeaders>[3]> = {}) => nightLeaders(file, file, '2026-01-03', { ...OPTS, ...o });

  it('one row per player of that day only, with his game; same shown minutes = same rank, the next rank is skipped', () => {
    const r = day();
    // 10:00 three times (600, 600, 600.4 s all read "10:00"), then the one who sat all of it
    expect(r.map((x) => [x.rank, x.id, x.game])).toEqual([[1, 1, '0020000003'], [1, 2, '0020000004'], [1, 4, '0020000003'], [4, 5, '0020000004']]);
    expect(r[0]).toMatchObject({ team: 'AAA', opp: 'CCC', home: false, min: 600, pts: 7 });
    expect(r[1]).toMatchObject({ team: 'BBB', opp: 'DDD', home: true });
  });
  it('4th quarter / second half, overtime and garbage time change the night and "usually" together', () => {
    const one = (o: Parameters<typeof day>[0]) => day(o).find((x) => x.id === 1)!;
    expect([one({}).min, one({}).usual]).toEqual([600, (400 + 500 + 600) / 3]);
    expect([one({ noGarbage: false }).min, one({ noGarbage: false }).usual]).toEqual([720, (400 + 500 + 720) / 3]);
    expect([one({ ot: true }).min, one({ ot: true }).usual]).toEqual([900, (400 + 500 + 900) / 3]);
    expect([one({ part: 'h2' }).min, one({ part: 'h2' }).usual]).toEqual([1200, (700 + 800 + 1200) / 3]);
    expect([one({ sort: 'pts' }).pts, one({ sort: 'pts' }).usual]).toEqual([7, (4 + 5 + 7) / 3]);
  });
  it(`fewer than ${USUAL_MIN_GAMES} games: no "usually"`, () => {
    expect(day().find((x) => x.id === 2)!.usual).toBeNull();
    expect(day().find((x) => x.id === 1)!.usual).not.toBeNull();
  });
  it('one team only: its players, ranked among themselves; a day with nothing: no rows', () => {
    expect(day({ team: 'BBB' }).map((x) => [x.rank, x.id])).toEqual([[1, 2]]);
    expect(nightLeaders(file, file, '2026-01-09', OPTS)).toEqual([]);
  });
});

it('a real game: the night\'s numbers = the game file\'s, "usually" = the season number of the Season choice', () => {
  const g = loadFixtureGame(fixtureIds[0]!);
  const one = buildQuartersFile([g]);
  const rows = nightLeaders(one, one, g.date, { ...OPTS, noGarbage: false });
  expect(rows).toHaveLength(g.players.filter((p) => p.played && p.stints.length).length);
  for (const r of rows) {
    const p = g.players.find((x) => x.id === r.id)!;
    expect(r.pts).toBe(p.ptsQ?.[3] ?? 0);
    expect(r.min).toBeCloseTo(p.stints.reduce((x, [s, e]) => x + Math.max(0, Math.min(e, 2880) - Math.max(s, 2160)), 0), 0);
  }
  const all = JSON.parse(readFileSync('data/2025-26/quarters.json', 'utf8')) as QuartersFile;
  const season = { ...all, games: all.games.filter((x) => x[0].startsWith('002')) };
  for (const o of [OPTS, { ...OPTS, part: 'h2', ot: true, sort: 'pts' }, { ...OPTS, sort: 'usg', noGarbage: false }] as const) {
    const want = new Map(leaders(season, { ...o, window: 'season' }).map((r) => [r.id, r[o.sort]]));
    const night = nightLeaders(all, season, '2025-11-10', o).filter((r) => want.has(r.id));
    expect(night.length).toBeGreaterThan(50);
    for (const r of night) expect(r.usual).toBe(want.get(r.id));
  }
});

it('the latest day with data: a later day that is only scheduled does not count', () => {
  const index = [{ id: '0022600001', date: '2026-10-20', home: 'DET', away: 'BOS' }] as GameIndexEntry[];
  const schedule = [{ id: '0022600002', date: '2026-10-21', home: 'NYK', away: 'PHI' }] as ScheduleEntry[];
  expect(slateDates(index, schedule)).toEqual({ dates: ['2026-10-20', '2026-10-21'], latestFinished: '2026-10-20' });
});

describe('the address (private site)', () => {
  const l = (url: string) => {
    const r = parse(url);
    if (r.view !== 'leaders') throw new Error(r.view);
    return r;
  };
  it('no choice = Last night; a choice in an old link still opens that choice', () => {
    expect(l('/leaders').leaders.night).toBe(true);
    expect(l('/leaders?s=2026-27&date=2026-12-26').leaders).toMatchObject({ night: true, date: '2026-12-26' });
    for (const [w, window] of [['5', 5], ['10', 10], ['season', 'season']] as const) {
      expect(l(`/leaders?w=${w}`).leaders.night).toBeUndefined();
      expect(l(`/leaders?w=${w}`).filters.window).toBe(window);
    }
  });
  it('every choice survives a round trip', () => {
    for (const url of ['/leaders?s=2026-27', '/leaders?date=2026-12-26&s=2026-27', '/leaders?s=2026-27&w=season', '/leaders?s=2026-27&w=10&part=h2']) expect(new URLSearchParams(format(parse(url)).split('?')[1]).toString().split('&').sort()).toEqual(url.split('?')[1]!.split('&').sort());
  });
  it('the Leaders place opens Last night, whatever the page before counted; another season forgets the day', () => {
    expect(format(tabRoute('leaders', { team: null, season: '2026-27', filters: { ...DEFAULT_FILTERS, window: 10 } }))).toBe('/leaders?s=2026-27');
    expect(format(withSeason(parse('/leaders?date=2026-12-26&s=2026-27'), '2025-26'))).toBe('/leaders?s=2025-26');
  });
  it('words: the day in the switch, the help part', () => {
    expect(dayShort('2026-12-26')).toBe('Sat, Dec 26');
    expect(HELP_SECTIONS.some(([id]) => id === 'lastnight')).toBe(true);
    expect(nightRule().join(' ')).toContain(`fewer than ${USUAL_MIN_GAMES}`);
  });
});
