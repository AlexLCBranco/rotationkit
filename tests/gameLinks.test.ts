import { describe, expect, it } from 'vitest';
import { BOX_SCORE_BASE_URL, boxScoreUrl, calendarkitUrl, gameBoardUrl, statLineShiftUrl, statmuseUrl, wowyUrl, teamScheduleUrl } from '../src/app/gameLinks.ts';
import { TEAMS } from '../src/data/teams.ts';
import { lastPlayed } from '../src/domain/nextGame.ts';
import type { ScheduleEntry } from '../src/domain/types.ts';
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

// RK-63: the buttons to the owner's other tools, from a fixture player and game.
describe("addresses of the owner's other tools", () => {
  const g = loadFixtureGame('0022600092'); // PHX @ POR
  it("StatMuse: the builder with the player's full name filled in (the gauntlet's rule)", () => {
    const p = g.players.find((x) => x.team === 'PHX' && x.played)!;
    const url = new URL(statmuseUrl(p.name));
    expect([url.origin, url.pathname, [...url.searchParams]]).toEqual(['https://statmuse-builder.vercel.app', '/', [['player', p.name]]]);
    expect(statmuseUrl('Luka Dončić')).toBe('https://statmuse-builder.vercel.app/?player=Luka%20Don%C4%8Di%C4%87');
  });
  it("CAL: the team's schedule on calendarkit; Board: the game's board on the whiteboard", () => {
    expect(teamScheduleUrl(g.home.tri)).toBe('https://gauntlet-home.vercel.app/calendar?view=team&layout=calendar&team=POR');
    expect(gameBoardUrl(g.id)).toBe('https://gauntlet-home.vercel.app/?game=0022600092');
  });
  it('databallr (RK-73): both tools opened on the player, his team and the season', () => {
    const him = { id: 1630558, team: 'MIA', season: '2026-27' };
    expect(wowyUrl(him)).toBe('https://databallr.com/wowy?team=MIA&from=2027&to=2027&players=1630558');
    expect(statLineShiftUrl(him)).toBe('https://databallr.com/StatLineShift/MIA/2027/2027/1630558/regular');
    expect(statLineShiftUrl({ id: 1630174, team: 'IND', season: '2025-26' })).toBe('https://databallr.com/StatLineShift/IND/2026/2026/1630174/regular');
  });
  it("Box: the team's last game, also one that is played but not in the data yet", () => {
    const last = lastPlayed([g], [], 'PHX', '2026-27');
    expect(last).toEqual({ date: '2026-10-21', away: 'PHX', home: 'POR' });
    expect(boxScoreUrl(last!, 'https://hoopsjunkie.io')).toBe('https://hoopsjunkie.io/games/2026-10-21/phx-vs-por');
    const entry = (id: string, date: string): ScheduleEntry => ({ id, date, away: 'LAL', home: 'PHX', status: 'scheduled' });
    expect(lastPlayed([g], [entry('0022600100', '2026-10-23')], 'PHX', '2026-27')).toMatchObject({ date: '2026-10-23', away: 'LAL', home: 'PHX' });
    expect(lastPlayed([g], [entry('0022600001', '2026-10-20')], 'PHX', '2026-27')).toEqual(last); // an older gap is not the last game
    expect(lastPlayed([], [], 'PHX', '2026-27')).toBeNull();
  });
});
