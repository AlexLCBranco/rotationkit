// RK-57: a player's whole line per stint (PlayerGame.lineS) from the play-by-play, and the words it is shown in.

import { describe, expect, it } from 'vitest';
import { fixtureIds, loadFixtureGame, loadRawFixture } from './fixtures.ts';
import { FULL_SWEEP, sweepGames, WHOLE_DATA_TIMEOUT } from './data.ts';
import { addStintLines } from '../scripts/lib/backfill.ts';
import { averageShots, gameLines, stintLines } from '../src/app/stintWords.ts';
import { toEvents } from '../src/domain/pbp.ts';
import { normalizeGame } from '../src/domain/normalize.ts';
import { boxLine, countLetters, gameLineOf, lettersOf, lineTotals, LINE_KEYS, pointsOf, stintLineOf } from '../src/domain/stintLine.ts';
import { validateGame } from '../src/domain/validate.ts';
import { qualityNotes } from '../src/domain/quality.ts';
import type { Game, Stint } from '../src/domain/types.ts';

const pts = (s: string) => pointsOf(countLetters(s))!;

describe('the line per stint (fixtures)', () => {
  for (const id of fixtureIds)
    it(`${id}: every player's stints add up to his box score, and their shots to their points`, () => {
      const g = loadFixtureGame(id);
      expect(g.stintLine).toBe(true);
      const box = new Map([...loadRawFixture(id).boxscore.game.homeTeam.players, ...loadRawFixture(id).boxscore.game.awayTeam.players].map((p) => [p.personId, boxLine(p.statistics)]));
      for (const p of g.players) {
        expect([p.name, countLetters(p.lineS ?? '')]).toEqual([p.name, box.get(p.id)]);
        expect([p.name, p.lineBox]).toEqual([p.name, undefined]);
        const by = (p.lineS ?? '').split(',');
        expect(by.length).toBeLessThanOrEqual(Math.max(1, p.stints.length));
        p.stints.forEach((_, i) => expect([p.name, i, pts(by[i] ?? '')]).toEqual([p.name, i, p.ptsS?.[i] ?? 0]));
      }
    });

  it('a free throw after a substitution at the same clock lands in the right stint, made or missed (real case)', () => {
    // 0022500643, 4th quarter: Brunson goes out, comes back and shoots a free throw, all at one clock (tests/stintPoints.test.ts).
    const id = '0022500643';
    const raw = loadRawFixture(id);
    const isIt = (a: object) => /Brunson away-from-play Free Throw 1 of 1/.test(String((a as { description?: string }).description ?? ''));
    const ft = toEvents(raw.playbyplay.game.actions).find((e) => isIt(e.a))!;
    const at = (g: Game) => {
      const p = g.players.find((x) => x.id === ft.a.personId)!;
      const of = (k: number) => stintLineOf(g, p, p.stints[k]!)!;
      return { back: of(p.stints.findIndex((s) => s[0] === ft.t)), before: of(p.stints.findIndex((s) => s[1] === ft.t)) };
    };
    const made = at(loadFixtureGame(id));
    expect(made.back.ftm).toBe(1);
    const missed = structuredClone(raw);
    missed.playbyplay.game.actions.find(isIt)!.shotResult = 'Missed';
    // (his box score now differs by that one made free throw, so "made" is left out for him; the try is still his)
    const after = at(normalizeGame(missed));
    expect([after.back.ftm, after.back.fta, after.before.fta]).toEqual([undefined, made.back.fta, made.before.fta]);
  });

  it('who gets what from one play', () => {
    const a = { actionNumber: 1, orderNumber: 1, clock: '', period: 1, scoreHome: '0', scoreAway: '0' };
    expect(lettersOf({ ...a, actionType: '3pt', shotResult: 'Made', personId: 1, assistPersonId: 2 })).toEqual([[1, '3'], [2, 'a']]);
    expect(lettersOf({ ...a, actionType: '2pt', shotResult: 'Missed', personId: 1 })).toEqual([[1, 'x']]);
    expect(lettersOf({ ...a, actionType: 'rebound', subType: 'offensive', personId: 0 })).toEqual([]); // the team's
    expect(lettersOf({ ...a, actionType: 'foul', personId: 1 })).toEqual([]);
  });

  it('a number that does not add up is left out for that player only, with the box score kept, and reported', () => {
    const raw = structuredClone(loadRawFixture('0022600088'));
    const him = raw.boxscore.game.homeTeam.players.find((p) => p.played === '1' && p.statistics.assists > 0)!;
    him.statistics.assists += 1;
    const g = normalizeGame(raw);
    const p = g.players.find((x) => x.id === him.personId)!;
    expect(p.lineBox).toEqual({ ast: him.statistics.assists });
    expect(stintLineOf(g, p, p.stints[0]!)).not.toHaveProperty('ast');
    expect(stintLineOf(g, p, p.stints[0]!)).toHaveProperty('fga');
    expect(gameLineOf(g, p)!.ast).toBe(him.statistics.assists);
    expect(g.players.filter((x) => x.lineBox)).toHaveLength(1);
    const issues = validateGame(g).filter((i) => i.check === 'stint-line');
    expect(issues).toHaveLength(1);
    expect(issues[0]!.detail).toContain('ast');
    // it is no warning on the game: his minutes and stints are right
    expect(qualityNotes(g, issues)).toEqual([]);
  });
});

describe('a bar over a quarter break, and a game without the numbers', () => {
  const p = { stints: [[600, 720, 1], [720, 900, 2], [1000, 1000, 1], [1000, 1100, 0]] as Stint[], lineS: '2,x3,1,t' };
  it('adds up exactly the stints under the bar', () => {
    const g = { stintLine: true } as const;
    expect(stintLineOf(g, p, [600, 900, 3])).toMatchObject({ fgm: 2, fga: 3, tpm: 1, tpa: 1, ftm: 0 });
    expect(stintLineOf(g, p, [1000, 1100, 0])).toMatchObject({ ftm: 0, tov: 1 });
    expect(stintLineOf(g, p, [1000, 1000, 1])).toMatchObject({ ftm: 1, tov: 0 });
    expect(stintLineOf({}, p, [600, 900, 3])).toBeNull();
  });
});

describe('the words', () => {
  const line = countLetters('2xxyadt'); // 1-4, 0-1
  it('three short lines', () => {
    expect(stintLines([0, 502, 4, [113]], 2, countLetters('2xyaddt'))).toEqual(['Q1 12:00 → 3:38 · 8:22 on the floor', '2 pts · 1-3 FG (33%) · 0-1 3P · 0-0 FT', '1 ast · 2 reb · 1 TO · 1 foul (Q1 10:07) · +/- +4']);
  });
  it('a stint with no shot has no percentage', () => {
    expect(stintLines([0, 60, 0], 0, countLetters(''))).toEqual(['Q1 12:00 → 11:00 · 1:00 on the floor', '0 pts · 0-0 FG · 0-0 3P · 0-0 FT', '0 ast · 0 reb · 0 TO · no fouls · +/- 0']);
  });
  it('over a quarter break the clocks and each part stand first, as before', () => {
    expect(stintLines([600, 900, 0, [610, 800]], 0, line)[0]).toBe('In Q1 2:00 → out Q2 9:00 · 5:00 — Q1 2:00, Q2 3:00');
    expect(stintLines([600, 900, 0, [610, 800]], 0, line)[2]).toContain('2 fouls (Q1 1:50, Q2 10:40)');
  });
  it('a game file with no points per stint: the points of his made shots there', () => {
    expect(stintLines([0, 60, 0], null, countLetters('23x1'))[1]).toBe('6 pts · 2-3 FG (67%) · 1-1 3P · 1-1 FT');
    expect(pointsOf({ fga: 1 })).toBeNull();
  });
  it('switched off in Settings', () => {
    expect(stintLines([0, 60, 0], 1, line, ['tov', 'fg', 'ft']).slice(1)).toEqual(['1 pt · 0-1 3P', '1 ast · 1 reb · no fouls · +/- 0']);
  });
  it('a game without the numbers, or one that does not add up, says so and never shows 0', () => {
    expect(stintLines([0, 60, 0], 2, null).slice(1)).toEqual(['2 pts · shots and turnovers not available for this game', 'no fouls · +/- 0']);
    const { oreb: _, ...some } = line;
    void _;
    expect(stintLines([0, 60, 0], 2, some).slice(1)).toEqual(['2 pts · 1-4 FG (25%) · 0-1 3P · 0-0 FT · rebounds not available for this game', '1 ast · 1 TO · no fouls · +/- 0']);
  });
  it("a row's Min: the whole game from the box score", () => {
    const g = loadFixtureGame('0022600088');
    const raw = loadRawFixture('0022600088').boxscore.game;
    const s = [...raw.homeTeam.players].sort((a, b) => b.statistics.points - a.statistics.points)[0]!;
    const p = g.players.find((x) => x.id === s.personId)!;
    const text = gameLines(p, gameLineOf(g, p));
    const b = s.statistics;
    expect(text).toMatch(/^Whole game: \d+:\d\d on the floor\n/);
    expect(text).toContain(`${b.points} pts · ${b.fieldGoalsMade}-${b.fieldGoalsAttempted} FG`);
    expect(text).toContain(`${b.assists} ast · ${b.reboundsTotal} reb · ${b.turnovers} TO`);
    expect(gameLines(p, null)).toContain('shots and turnovers not available for this game');
  });
  it('the average line: totals over the games he played, or for how many the numbers are there', () => {
    const g = loadFixtureGame('0022600088');
    const p = g.players.find((x) => (x.lineS ?? '').includes('3') && x.lineS!.includes('t'))!;
    const n = gameLineOf(g, p)!;
    const t = lineTotals([g, g], p.id, p.team);
    expect([t.games, t.played, t.sum.fga]).toEqual([2, 2, 2 * n.fga]);
    expect(averageShots(t)).toBe(`FG ${Math.round((100 * n.fgm) / n.fga)}% · 3P ${Math.round((100 * n.tpm) / n.tpa)}% · ${n.tov.toFixed(1)} TO`);
    const { stintLine: _, ...old } = g;
    void _;
    expect(averageShots(lineTotals([g, old as Game], p.id, p.team))).toBe('shots and turnovers known for 1 of 2 games');
  });
});

describe('backfill', () => {
  it('adds the numbers only when the stints are identical; nothing else changes', () => {
    const fresh = loadFixtureGame('0022600088');
    const old = structuredClone(fresh);
    delete old.stintLine;
    for (const p of old.players) delete p.lineS;
    const r = addStintLines(old, fresh);
    expect('game' in r && r.game).toEqual(fresh);
    old.players.find((p) => p.stints.length)!.stints[0]![1] += 1;
    expect(addStintLines(old, fresh)).toMatchObject({ skip: expect.stringContaining('differ') });
  });
});

describe('committed games (whole-data sweep)', () => {
  it(
    'nearly every game has the numbers; shots add up to the points of each stint, and the whole game to the box score',
    () => {
      const all = sweepGames();
      if (FULL_SWEEP) expect(all.filter((g) => !g.stintLine).length).toBeLessThan(all.length / 100);
      for (const g of all) {
        if (!g.stintLine) continue;
        for (const p of g.players) {
          const by = (p.lineS ?? '').split(',');
          const line = gameLineOf(g, p)!;
          const bad: string[] = [];
          if (p.lineS && by.length > p.stints.length) bad.push('more parts than stints');
          if (!p.lineBox && pts(p.lineS ?? '') !== (p.ptsQ ?? []).reduce((a, b) => a + b, 0)) bad.push('points of the game');
          if (!p.lineBox && g.stintPts) p.stints.forEach((_, i) => pts(by[i] ?? '') !== (p.ptsS?.[i] ?? 0) && bad.push(`points of stint ${i}`));
          if (line.ast !== p.ast || line.oreb + line.dreb !== p.reb) bad.push('assists or rebounds');
          if (g.usg && (line.fga !== (p.fga ?? 0) || line.fta !== (p.fta ?? 0) || line.tov !== (p.tov ?? 0))) bad.push('shots or turnovers');
          if (LINE_KEYS.some((k) => line[k] < 0)) bad.push('negative');
          if (bad.length) expect([g.id, p.name, bad]).toEqual([g.id, p.name, []]);
        }
      }
    },
    WHOLE_DATA_TIMEOUT,
  );
});
