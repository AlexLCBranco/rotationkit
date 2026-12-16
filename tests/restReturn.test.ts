// RK-34 "4th quarter: rest and return": the rule on hand-made 4th quarters, the league rows on a hand-made season
// file, and the player page count = the league page count on real data.

import { describe, expect, it } from 'vitest';
import { loadSeason, WHOLE_DATA_TIMEOUT } from './data.ts';
import { buildRRFile, playerRR, restAndReturn, rrRows, sortRows, type RRFile, type RRGame } from '../src/domain/restReturn.ts';
import { format, parse } from '../src/app/route.ts';

// Q4 stints in seconds since 12:00 (12:00 = 0, 7:30 = 270, 4:10 = 470, 0:00 = 720).
describe('restAndReturn: one 4th quarter', () => {
  it('on 12:00–7:30, back 4:10–0:00 counts: sits at 7:30, back at 4:10, rest 3:20', () => {
    expect(restAndReturn([[0, 270], [470, 720]])).toEqual({ sit: 450, back: 250, rest: 200 });
  });
  it('on the whole quarter does not count', () => {
    expect(restAndReturn([[0, 720]])).toBeNull();
    // out and back in at the same clock is still the whole quarter
    expect(restAndReturn([[0, 300], [300, 720]])).toBeNull();
  });
  it('out and never back does not count', () => {
    expect(restAndReturn([[0, 270]])).toBeNull();
  });
  it('back in but subbed out before 2:00 does not count', () => {
    expect(restAndReturn([[0, 270], [470, 650]])).toBeNull();
    expect(restAndReturn([[0, 270], [470, 640], [660, 720]])).toBeNull();
  });
  it('not on court at 12:00 does not count', () => {
    expect(restAndReturn([[30, 270], [470, 720]])).toBeNull();
  });
  it('two rests: sits at his first exit, back for good at the last stretch, rest = all the time off', () => {
    expect(restAndReturn([[0, 180], [240, 400], [500, 720]])).toEqual({ sit: 540, back: 220, rest: 160 });
  });
});

const g = (id: string, date: string, close: 0 | 1, q4: [number, number][], sec = 2000): RRGame => [id, date, 'BOS', 'CLE', close, [[1, 1, sec, ...(close ? [q4] : [])] as RRGame[5][number], [2, 1, 100, ...(close ? [[[0, 720] as [number, number]]] : [])] as RRGame[5][number]]];

describe('rrRows: the league table', () => {
  const file: RRFile = {
    names: { 1: 'Star One', 2: 'Bench Two' },
    games: [
      g('0022600001', '2026-11-01', 1, [[0, 270], [470, 720]]),
      g('0022600002', '2026-11-03', 1, [[0, 300], [420, 720]]),
      g('0022600003', '2026-11-05', 1, [[0, 720]]),
      // a blowout (not a close game) never counts, even with the same stints
      g('0022600004', '2026-11-07', 0, [[0, 270], [470, 720]]),
      // postseason: only in the postseason set
      g('0042600001', '2027-04-20', 1, [[0, 270], [470, 720]]),
    ],
  };
  it('counts close games only; medians; newest game first', () => {
    const [r, ...rest] = rrRows(file);
    expect(rest).toEqual([]);
    expect(r).toMatchObject({ id: 1, team: 'CLE', hits: 2, close: 3, sit: (450 + 420) / 2, back: (250 + 300) / 2, rest: (200 + 120) / 2, main: true });
    expect(r!.games.map((x) => x.game)).toEqual(['0022600002', '0022600001']);
    expect(r!.games[0]).toMatchObject({ opp: 'BOS', home: true });
    expect(rrRows(file, { set: 'post' }).map((x) => [x.id, x.hits, x.close])).toEqual([[1, 1, 1]]);
    expect(rrRows(file, { team: 'BOS' })).toEqual([]);
  });
  it('main players: only the top players by minutes per game, unless "everyone"', () => {
    const many: RRFile = { names: {}, games: [['0022600009', '2026-11-09', 'BOS', 'CLE', 1, [1, 2, 3, 4, 5, 6].map((id) => [id, 1, 3000 - id * 100, [[0, 270], [470, 720]]])]] };
    expect(rrRows(many).map((r) => r.id).sort()).toEqual([1, 2, 3, 4, 5]);
    expect(rrRows(many, { all: true }).map((r) => r.id).sort()).toEqual([1, 2, 3, 4, 5, 6]);
  });
  it('sorting by a column and its other direction', () => {
    const rows = rrRows({ ...file, games: [...file.games, g('0022600010', '2026-11-10', 1, [[0, 100], [600, 720]])] }, { all: true });
    expect(sortRows(rows, 'sit', false)[0]!.id).toBe(1);
    expect(sortRows(rows, 'name', false).map((r) => r.name)).toEqual(['Star One']);
  });
});

describe('route', () => {
  it('/q4rest round-trips its settings', () => {
    const url = '/q4rest?s=2026-27&lt=CLE&all=1&sort=sit&flip=1&pl=CLE-1628378';
    const r = parse(url);
    expect(r).toMatchObject({ view: 'q4rest', season: '2026-27', q4rest: { only: 'CLE', all: true, sort: 'sit', flip: true, pick: 'CLE-1628378' } });
    expect(format(r)).toBe(url);
    expect(parse('/q4rest?sort=bogus&pl=x').view === 'q4rest' && (parse('/q4rest?sort=bogus&pl=x') as { q4rest: unknown }).q4rest).toEqual({ only: null, all: false, sort: 'hits', flip: false, pick: null });
  });
});

describe('real data: the player page count = the league page count', () => {
  it(
    '2026-27: every row of the league page (everyone) = playerRR on that team\'s games',
    () => {
      const games = loadSeason('2026-27');
      const rows = rrRows(buildRRFile(games), { all: true });
      expect(rows.length).toBeGreaterThan(20);
      for (const r of rows) {
        const teamGames = games.filter((x) => x.home.tri === r.team || x.away.tri === r.team);
        expect(playerRR(teamGames, r.id, r.team), `${r.name} ${r.team}`).toEqual({ close: r.close, hits: r.hits, main: r.main });
      }
    },
    WHOLE_DATA_TIMEOUT,
  );
});
