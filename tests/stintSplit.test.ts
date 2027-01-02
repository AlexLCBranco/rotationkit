// RK-5: stints that run across a quarter break, shown in parts.
import { describe, expect, it } from 'vitest';
import { NO_GAPS, QUARTER_GAPS, QuarterScale } from '../src/domain/quarterScale.ts';
import { layoutRow } from '../src/domain/gameChart.ts';
import { barLabel, mergeContinuous, stintParts, stintSplitText } from '../src/domain/stints.ts';
import type { PlayerGame, Stint } from '../src/domain/types.ts';

// Q2 ends at 1440, Q3 at 2160, Q4 at 2880, OT at 3180.
const textPx = (t: string) => t.length * 6.2 + 8;
const Q2Q3: Stint = [1026, 2160, 4]; // 6:54 of Q2 + 12:00 of Q3 = 18:54
const Q2Q4: Stint = [1310, 2345, 0]; // 2:10 + 12:00 + 3:05

describe('stintParts', () => {
  it('cuts a stint at each break it crosses', () => {
    expect(stintParts(Q2Q3)).toEqual([
      { a: 1026, b: 1440, period: 2 },
      { a: 1440, b: 2160, period: 3 },
    ]);
    expect(stintParts(Q2Q4).map((p) => [p.period, p.b - p.a])).toEqual([
      [2, 130],
      [3, 720],
      [4, 185],
    ]);
  });
  it('keeps a stint inside one quarter whole; overtime breaks count', () => {
    expect(stintParts([100, 400, 0])).toEqual([{ a: 100, b: 400, period: 1 }]);
    expect(stintParts([2700, 3000, 0]).map((p) => [p.period, p.b - p.a])).toEqual([
      [4, 180],
      [5, 120],
    ]);
  });
  it('follows mergeContinuous: two stored stints across Q2→Q3 become one run in two parts', () => {
    const [run] = mergeContinuous([
      [1026, 1440, 1],
      [1440, 2160, 3],
    ]);
    expect(run!.slice(0, 3)).toEqual([1026, 2160, 4]);
    expect(stintParts(run!)).toHaveLength(2);
  });
});

describe('stintSplitText (tooltip)', () => {
  it('total plus each quarter', () => {
    expect(stintSplitText(Q2Q3)).toBe('18:54 — Q2 6:54, Q3 12:00');
    expect(stintSplitText(Q2Q4)).toBe('17:15 — Q2 2:10, Q3 12:00, Q4 3:05');
    expect(stintSplitText([2700, 3000, 0])).toBe('5:00 — Q4 3:00, OT 2:00');
    expect(stintSplitText([100, 400, 0])).toBe('5:00');
  });
});

describe('barLabel: one label for the whole stint (RK-72)', () => {
  it('the whole length; points when they fit; nothing when it does not fit', () => {
    expect(barLabel(Q2Q3, 500, null, textPx, 40)).toBe('18:54');
    expect(barLabel(Q2Q3, 500, 17, textPx, 40)).toBe('18:54 · 17p');
    expect(barLabel(Q2Q3, 45, 17, textPx, 40)).toBe('18:54');
    expect(barLabel(Q2Q3, 45, null, (t) => t.length * 10, 40)).toBeNull(); // 50 px of text in a 45 px bar (RK-30)
    expect(barLabel(Q2Q3, 30, null, () => 10, 40)).toBeNull();
  });
});

describe('quarters as separate blocks (RK-72)', () => {
  const gaps = QUARTER_GAPS.desktop;
  const s = new QuarterScale(4, gaps, 0, 2880 + 2 * gaps.gap + gaps.half); // 1 px per second
  it('four blocks; the halftime gap is wider; overtime is a fifth block', () => {
    expect(s.k).toBe(1);
    expect(s.blocks.map((b) => s.x(b.a))).toEqual([0, 726, 1458, 2184]);
    expect(s.blocks.map((b) => s.xEnd(b.b))).toEqual([720, 1446, 2178, 2904]);
    for (const g of Object.values(QUARTER_GAPS)) expect(g.half).toBeGreaterThan(g.gap);
    expect(new QuarterScale(5, gaps).blocks.map((b) => [b.period, b.before])).toEqual([[1, 0], [2, 6], [3, 12], [4, 6], [5, 6]]);
  });
  it('a stint over a quarter\'s end: two pieces, one label over the gap', () => {
    expect(s.pieces(1310, 1500)).toEqual([
      { a: 1310, b: 1440, period: 2, x: 1316, w: 130 },
      { a: 1440, b: 1500, period: 3, x: 1458, w: 60 },
    ]);
    const l = s.labelX(1310, 1500, 40);
    expect(l).toEqual({ x: 1452 - 20, overGap: true });
    // a piece shorter than half the label: still over the gap, and never past the stint's end
    expect(s.labelX(1026, 1445, 40)).toEqual({ x: 1463 - 40, overGap: true });
    expect(s.labelX(100, 400, 40)).toEqual({ x: 230, overGap: false });
  });
  it('a pixel gives its moment back; in a gap, the break', () => {
    for (const t of [0, 300, 720.5, 1439, 1441, 2160, 2880]) expect(s.tAt(s.x(t))).toBeCloseTo(t, 6);
    expect(s.tAt(1450)).toBe(1440);
  });
  it('without gaps it is the plain scale', () => {
    const p = new QuarterScale(5, NO_GAPS, 2160, 1020);
    expect([p.x(2160), p.x(2880), p.x(3180), p.left(2880)]).toEqual([0, 720, 1020, '70.588235%']);
  });
  it('the game chart: two bars, one label with the whole length, on the bars', () => {
    const p = { id: 1, name: 'A B', team: 'AAA', starter: true, played: true, min: 0, pts: 0, reb: 0, ast: 0, pf: 0, pm: 0, stints: [[1026, 1440, 0], [1440, 2160, 0], [2300, 2880, 0]], ptsS: [3, 4, 5] } as unknown as PlayerGame;
    const r = layoutRow(p, 4, s.width, { gaps, join: true, points: true });
    expect(r.bars.map((b) => [b.x, b.w, b.goesOn, b.label.text])).toEqual([
      [1032, 414, false, '18:54 · 7p'],
      [1458, 720, true, ''],
      [2324, 580, false, '9:40 · 5p'],
    ]);
    const l = r.bars[0]!.label;
    expect(l.x).toBeLessThan(1446);
    expect(l.x + l.w).toBeGreaterThan(1458);
  });
});
