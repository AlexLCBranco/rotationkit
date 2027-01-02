// RK-38: a short bar's time outside it: right of it, else left, else just above; under 20 s none; never overlapping.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { NO_GAPS, QUARTER_GAPS, QuarterScale } from '../src/domain/quarterScale.ts';
import { barLabel, mergeContinuousPts, outsideLabels, unlabelled, type OutLabel } from '../src/domain/stints.ts';
import type { Game, Stint } from '../src/domain/types.ts';

const px = (t: string) => t.length * 7 + 4; // label width estimate (outside, normal type)
const small = (t: string) => t.length * 6 + 4;
const k = 0.25; // 720 px for 48 minutes, as on a computer: a 1:12 bar is 18 px, too narrow for its time
const st = (a: number, b: number): Stint => [a, b, 0];
const place = (stints: Stint[], width = 720) => {
  const labs = stints.map((s) => barLabel(s, (s[1] - s[0]) * k, null, (t) => t.length * 7 + 10, 40));
  return outsideLabels(unlabelled(stints, labs, stints.map(() => null)), stints, new QuarterScale(4, NO_GAPS, 0, width), px, small);
};

describe('outside labels (RK-38)', () => {
  it('a 1:12 bar with a free gap on the right: its time right of it', () => {
    const out = place([st(0, 600), st(648, 720), st(900, 1400)]);
    expect(out).toEqual([expect.objectContaining({ text: '1:12', side: 'right', a: 648 })]);
    expect(out[0]!.x).toBeGreaterThan(720 * k);
  });
  it('gap on the right taken, gap on the left free: left of it', () => {
    const out = place([st(0, 400), st(648, 720), st(724, 1400)]);
    expect(out).toEqual([expect.objectContaining({ text: '1:12', side: 'left' })]);
    expect(out[0]!.x + out[0]!.w).toBeLessThan(648 * k);
  });
  it('gaps taken on both sides: just above it', () => {
    const out = place([st(0, 640), st(648, 720), st(724, 1400)]);
    expect(out).toEqual([expect.objectContaining({ text: '1:12', side: 'above' })]);
  });
  it('a 0:15 stint gets no label', () => {
    expect(place([st(0, 600), st(700, 715)])).toEqual([]);
  });
  it('points are added only when they still fit', () => {
    const stints = [st(0, 600), st(648, 720), st(1100, 1400)];
    const labs = stints.map((s) => barLabel(s, (s[1] - s[0]) * k, 3, (t) => t.length * 7 + 10, 40));
    const wide = outsideLabels(unlabelled(stints, labs, [3, 3, 3]), stints, new QuarterScale(4, NO_GAPS, 0, 720), px, small);
    expect(wide[0]!.text).toBe('1:12 · 3p');
    // Room for "1:12" on the right (next bar at 880) but not for "1:12 · 3p": no points.
    const tight = [st(0, 400), st(648, 720), st(880, 1400)];
    const labs2 = tight.map((s) => barLabel(s, (s[1] - s[0]) * k, 3, (t) => t.length * 7 + 10, 40));
    expect(outsideLabels(unlabelled(tight, labs2, [3, 3, 3]), tight, new QuarterScale(4, NO_GAPS, 0, 720), px, small)[0]).toMatchObject({ text: '1:12', side: 'right' });
  });

  it("Castle's Oct 23 vs HOU row: the 1:09 stint has a label and no two labels overlap", () => {
    const index = JSON.parse(readFileSync('data/2026-27/index.json', 'utf8')) as { id: string; date: string; home: string; away: string }[];
    const e = index.find((x) => x.date === '2026-10-23' && x.away === 'HOU' && x.home === 'SAS')!;
    const g = JSON.parse(readFileSync(`data/2026-27/games/${e.id}.json`, 'utf8')) as Game;
    const castle = g.players.find((p) => p.name === 'Stephon Castle')!;
    // A short stint of his that game, read from the data (RK-72: one that does not run over a quarter's end: that has one label with its other piece).
    const short = castle.stints.find(([a, b]) => b - a === 69);
    expect(short).toBeDefined();
    const { stints } = mergeContinuousPts(castle.stints, null);
    for (const width of [700, 250]) {
      const scale = new QuarterScale(4, QUARTER_GAPS.desktop, 0, width);
      const labs = stints.map((s) => barLabel(s, scale.xEnd(s[1]) - scale.x(s[0]), null, (t) => t.length * 7 + 10, 40));
      const out = outsideLabels(unlabelled(stints, labs, stints.map(() => null)), stints, scale, px, small);
      if (width === 700) expect(out.some((o) => o.text === '1:09' && o.a === short![0])).toBe(true);
      const overlap = (x: OutLabel, y: OutLabel) => x.side === 'above' === (y.side === 'above') && x.x < y.x + y.w && y.x < x.x + x.w;
      for (const [i, x] of out.entries()) {
        for (const y of out.slice(i + 1)) expect(overlap(x, y)).toBe(false);
        if (x.side !== 'above') for (const [a, b] of stints) expect(x.x + x.w <= scale.x(a) || x.x >= Math.max(scale.x(a) + 3, scale.xEnd(b))).toBe(true);
      }
    }
  });
});
