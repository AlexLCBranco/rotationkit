// RK-53: "Show" on the player page: only the 2nd half or the 4th quarter of a game. Davion Mitchell's real games.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { format, parse } from '../src/app/route.ts';
import { clockRange, halves, overtime, partAverage, partStints, PARTS, satTheRest, secondsIn } from '../src/domain/showPart.ts';
import { QUARTER_GAPS, QuarterScale } from '../src/domain/quarterScale.ts';
import { barLabel, closingPlace, mergeContinuousPts, outsideLabels, unlabelled } from '../src/domain/stints.ts';
import type { Game, Stint } from '../src/domain/types.ts';

const HIM = 1630558;
const game = (id: string) => JSON.parse(readFileSync(join(import.meta.dirname, '..', 'data', '2026-27', 'games', `${id}.json`), 'utf8')) as Game;
const his = (g: Game) => g.players.find((p) => p.id === HIM)!;
const IND = game('0022601212'); // Dec 7 @ IND: in for the last 1:02 of the 3rd and on into the 4th, out at 4:13 for good
const CHI = game('0022600428'); // Dec 23 vs CHI: out at 6:32 of the 4th for good
const CLE = game('0022601220'); // Dec 10 vs CLE: never back after 3:47 of the 3rd
const LAC = game('0022600186'); // Nov 4 @ LAC: the whole 4th and an overtime
const px = (t: string) => t.length * 7 + 10;

describe('partStints: the stints of a part', () => {
  it('a stint that crosses into the 4th leaves its 4th-quarter piece, with that piece\'s points and fouls', () => {
    const p = his(IND);
    expect(partStints(p.stints, p.ptsS!, 'q4')).toEqual({ stints: [[2160, 2627, -9, [2356]]], pts: [3] });
    expect(partStints(p.stints, p.ptsS!, 'h2').stints.map(([a, b]) => [a, b])).toEqual([[1440, 1912], [2098, 2160], [2160, 2627]]);
    // the same from a file that would not cut stints at the break
    expect(partStints([[2098, 2627, -13]], null, 'q4')).toEqual({ stints: [[2160, 2627, -13]], pts: null });
  });
  it('overtime is in neither part; a part he did not play is empty', () => {
    expect(partStints(his(LAC).stints, null, 'q4').stints.map(([a, b]) => [a, b])).toEqual([[2160, 2880]]);
    expect(secondsIn(his(LAC).stints, PARTS.h2.from, PARTS.h2.to)).toBe(526 + 128 + 720);
    expect(partStints(his(CLE).stints, null, 'q4').stints).toEqual([]);
  });
  it('the average of a part is over every game he played, also one he sat that part of', () => {
    expect(partAverage([IND, CHI, CLE], HIM, 'MIA', PARTS.q4.from, PARTS.q4.to)).toBeCloseTo((467 + 328 + 0) / 3);
    expect(partAverage([IND], 1, 'MIA', 0, 2880)).toBeNull();
  });
});

describe('RK-54: minutes in each half', () => {
  const sum = (g: Game) => his(g).stints.reduce((x, [a, b]) => x + b - a, 0);
  it('a stint across halftime counts on both sides', () => {
    expect(halves([[1200, 1500, 0], [2800, 2880, 0]])).toEqual([240, 60 + 80]);
  });
  it('overtime is in neither half, and said apart', () => {
    const [h1, h2] = halves(his(LAC).stints);
    expect(h2).toBe(526 + 128 + 720);
    const ot = overtime([LAC, IND], HIM, 'MIA')!;
    expect(ot.games).toBe(1);
    expect(h1 + h2 + ot.seconds).toBe(sum(LAC));
    expect(halves(his(IND).stints).reduce((a, b) => a + b)).toBe(sum(IND));
    expect(overtime([IND], HIM, 'MIA')).toBeNull();
  });
});

describe('the clock on the bars', () => {
  it('from and to; "end" at the end of a quarter; both quarters named over a break', () => {
    expect(clockRange(2160, 2361)).toBe('12:00 to 8:39');
    expect(clockRange(2570, 2880)).toBe('5:10 to end');
    expect(clockRange(1850, 2361)).toBe('Q3 5:10 to Q4 8:39');
  });
  it('2nd half: a stint over the break has one clock, with both quarters named (RK-72)', () => {
    const scale = new QuarterScale(4, QUARTER_GAPS.desktop, 1440, 1000);
    const { stints } = mergeContinuousPts(partStints(his(IND).stints, null, 'h2').stints, null);
    expect(stints.map(([a, b]) => [a, b])).toEqual([[1440, 1912], [2098, 2627]]);
    const labs = stints.map((s) => barLabel(s, scale.xEnd(s[1]) - scale.x(s[0]), null, px, 40, clockRange));
    expect(labs).toEqual(['12:00 to 4:08', 'Q3 1:02 to Q4 4:13']);
    // too narrow for it: beside the bar
    const [out] = outsideLabels(unlabelled(stints, [labs[0]!, null], [null, null]), stints, scale, px, px, clockRange);
    expect(out).toMatchObject({ text: 'Q3 1:02 to Q4 4:13', side: 'right' });
    expect(out!.x).toBeCloseTo(scale.xEnd(2627) + 3);
  });
});

describe('satTheRest: garbage time after he left', () => {
  it('left when it was a blowout: the score then; never came back in the 4th: the same', () => {
    expect(satTheRest(CHI, 'MIA', his(CHI).stints)).toBe('sat the rest · down 27');
    expect(satTheRest(CLE, 'MIA', his(CLE).stints)).toMatch(/^sat the rest · up \d+$/);
    expect(satTheRest(CLE, 'CLE', his(CLE).stints)).toMatch(/ · down \d+$/); // seen from the other side
  });
  it('not a blowout yet when he left: the lead when garbage time began', () => {
    const g = { ...CHI, margin: [[0, 0], [2300, 10], [2600, 22]] as [number, number][] };
    expect(satTheRest(g, 'MIA', [[2160, 2400, 0]])).toBe('sat the rest · up 22');
  });
  it('finished the game, or no garbage time after he left: nothing', () => {
    expect(satTheRest(LAC, 'MIA', his(LAC).stints)).toBeNull();
    expect(satTheRest({ ...CHI, margin: [[0, 0], [2520, 25], [2600, 8]] as [number, number][] }, 'MIA', [[2160, 2700, 0]] as Stint[])).toBeNull();
  });
});

describe('closingPlace: where those words go', () => {
  const lab = (x: number, w: number, side: 'right' | 'above') => ({ bar: 0, a: 0, text: '', side, x, w });
  it('after the last bar and its label; above when there is no room; nowhere when that is full', () => {
    expect(closingPlace(300, [], 150, 120, 800)).toEqual({ x: 308, side: 'row' });
    expect(closingPlace(300, [lab(303, 80, 'right')], 150, 120, 800)).toEqual({ x: 391, side: 'row' });
    expect(closingPlace(700, [lab(650, 60, 'above')], 150, 120, 800)).toEqual({ x: 527, side: 'above' });
    expect(closingPlace(90, [lab(10, 60, 'above')], 150, 120, 100)).toBeNull();
  });
});

it('the public site has no "Show": its address is read as the whole game', () => {
  expect(parse('/player/MIA/1630558?show=q4')).not.toHaveProperty('show');
  expect(format({ ...(parse('/player/MIA/1630558?s=2026-27') as Extract<ReturnType<typeof parse>, { view: 'player' }>), show: 'h2' })).toBe('/player/MIA/1630558?s=2026-27&show=h2');
});
