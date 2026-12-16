// RK-38: a short bar's time outside it: right of it, else left, else just above; under 20 s none; never overlapping.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { barLabels, mergeContinuousPts, outsideLabels, unlabelled, type OutLabel } from '../src/domain/stints.ts';
import type { Game, Stint } from '../src/domain/types.ts';

const px = (t: string) => t.length * 7 + 4; // label width estimate (outside, normal type)
const small = (t: string) => t.length * 6 + 4;
const k = 0.25; // 720 px for 48 minutes, as on a computer: a 1:12 bar is 18 px, too narrow for its time
const st = (a: number, b: number): Stint => [a, b, 0];
const place = (stints: Stint[], width = 720) => {
  const labs = stints.map((s) => barLabels(s, k, null, (t) => t.length * 7 + 10, 40));
  return outsideLabels(unlabelled(stints, labs, stints.map(() => null)), stints, k, px, small, width);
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
    const labs = stints.map((s) => barLabels(s, k, 3, (t) => t.length * 7 + 10, 40));
    const wide = outsideLabels(unlabelled(stints, labs, [3, 3, 3]), stints, k, px, small, 720);
    expect(wide[0]!.text).toBe('1:12 · 3p');
    // Room for "1:12" on the right (next bar at 880) but not for "1:12 · 3p": no points.
    const tight = [st(0, 400), st(648, 720), st(880, 1400)];
    const labs2 = tight.map((s) => barLabels(s, k, 3, (t) => t.length * 7 + 10, 40));
    expect(outsideLabels(unlabelled(tight, labs2, [3, 3, 3]), tight, k, px, small, 720)[0]).toMatchObject({ text: '1:12', side: 'right' });
  });

  it("Castle's Nov 23 @ SAC row: the 1:12 part has a label and no two labels overlap", () => {
    const index = JSON.parse(readFileSync('data/2026-27/index.json', 'utf8')) as { id: string; date: string; home: string; away: string }[];
    const e = index.find((x) => x.date === '2026-11-23' && x.away === 'SAS' && x.home === 'SAC')!;
    const g = JSON.parse(readFileSync(`data/2026-27/games/${e.id}.json`, 'utf8')) as Game;
    const castle = g.players.find((p) => p.name === 'Stephon Castle')!;
    // A short stint of his that game, read from the data (the owner's 1:12).
    const short = castle.stints.find(([a, b]) => b - a === 72);
    expect(short).toBeDefined();
    const { stints } = mergeContinuousPts(castle.stints, null);
    for (const width of [700, 250]) {
      const kk = width / 2880;
      const labs = stints.map((s) => barLabels(s, kk, null, (t) => t.length * 7 + 10, 40));
      const out = outsideLabels(unlabelled(stints, labs, stints.map(() => null)), stints, kk, px, small, width);
      if (width === 700) expect(out.some((o) => o.text === '1:12' && o.a === short![0])).toBe(true);
      const overlap = (x: OutLabel, y: OutLabel) => x.side === 'above' === (y.side === 'above') && x.x < y.x + y.w && y.x < x.x + x.w;
      for (const [i, x] of out.entries()) {
        for (const y of out.slice(i + 1)) expect(overlap(x, y)).toBe(false);
        if (x.side !== 'above') for (const [a, b] of stints) expect(x.x + x.w <= a * kk || x.x >= a * kk + Math.max(3, (b - a) * kk)).toBe(true);
      }
    }
  });
});
