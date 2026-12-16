import { describe, expect, it } from 'vitest';
import { BOX_SCORE_BASE_URL, boxScoreUrl, calendarkitUrl } from '../src/app/gameLinks.ts';
import { TEAMS } from '../src/data/teams.ts';
import { loadFixtureGame, loadRawFixture } from './fixtures.ts';

describe('game links', () => {
  it('calendarkit: league list view on the ET date with the game id', () => {
    expect(calendarkitUrl({ id: '0022600001', date: '2026-10-20' })).toBe(
      'https://gauntlet-home.vercel.app/calendar?view=league&layout=list&date=2026-10-20&game=0022600001',
    );
  });
  it('a game after midnight UTC keeps its ET date (PHX @ POR, 10 pm ET Oct 21 = 02:00 UTC Oct 22)', () => {
    const raw = loadRawFixture('0022600092').boxscore.game as unknown as { gameEt: string; gameTimeUTC: string };
    expect(raw.gameTimeUTC.slice(0, 10)).toBe('2026-10-22'); // the UTC date is the next day…
    const g = loadFixtureGame('0022600092'); // …but the normalized game date is the ET date
    expect(g.date).toBe('2026-10-21');
    expect(calendarkitUrl(g)).toBe('https://gauntlet-home.vercel.app/calendar?view=league&layout=list&date=2026-10-21&game=0022600092');
  });
});

// RK-41: the box score button's address (private site only). The tests run as a public build, so they pass the
// private base address themselves; the public default gives no address at all.
describe('box score address (Hoops Junkie)', () => {
  const HJ = 'https://hoopsjunkie.io';
  it('a normal game: /games/<ET date>/<away>-vs-<home>, lowercase', () => {
    expect(boxScoreUrl({ date: '2026-10-20', away: 'BOS', home: 'NYK' }, HJ)).toBe('https://hoopsjunkie.io/games/2026-10-20/bos-vs-nyk');
  });
  it('a game that ended after midnight UTC keeps its ET date (PHX @ POR, 10 pm ET Oct 21)', () => {
    const g = loadFixtureGame('0022600092');
    expect(boxScoreUrl({ date: g.date, away: g.away.tri, home: g.home.tri }, HJ)).toBe('https://hoopsjunkie.io/games/2026-10-21/phx-vs-por');
  });
  it('tricode exceptions: calendarkit has none, so every team is its own tricode in lowercase', () => {
    expect(TEAMS).toHaveLength(30);
    for (const t of TEAMS) expect(boxScoreUrl({ date: '2026-12-01', away: t.tricode, home: 'LAL' }, HJ)).toBe(`${HJ}/games/2026-12-01/${t.tricode.toLowerCase()}-vs-lal`);
  });
  it('no address without both teams', () => {
    expect(boxScoreUrl({ date: '2026-12-01', away: '', home: 'LAL' }, HJ)).toBeUndefined();
  });
  it('the public build has no address (and no Hoops Junkie text)', () => {
    expect(BOX_SCORE_BASE_URL).toBe('');
    expect(boxScoreUrl({ date: '2026-10-20', away: 'BOS', home: 'NYK' })).toBeUndefined();
  });
});
