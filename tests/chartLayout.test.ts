// RK-37: the team page's chart keeps its width and the "Games" squares get their own column after a 12 px gap.

import { describe, expect, it } from 'vitest';
import { CHART_BOX_MAX, chartLayout, SQ_GAP, SQ_PITCH } from '../src/domain/chartLayout.ts';

describe('chartLayout (RK-37)', () => {
  const left = 277; // the Hawks' longest name column
  it('at 1,280 px the chart, the gap and the squares fit in the box', () => {
    const l = chartLayout(1248, left, 25, false);
    expect(l.gap).toBe(SQ_GAP);
    expect(left + l.W + l.gap + l.gpWidth).toBeLessThanOrEqual(1248);
    expect(l.perLine).toBeGreaterThanOrEqual(6);
  });
  it('a wider window never stretches the chart, it gives the squares more room (one line at 1,536 px)', () => {
    const narrow = chartLayout(1248, left, 25, false);
    const wide = chartLayout(1504, left, 25, false);
    expect(wide.W).toBe(narrow.W);
    expect(wide.perLine).toBe(25);
    expect(wide.gpWidth).toBeGreaterThanOrEqual(25 * SQ_PITCH);
  });
  it('the chart is sized as on the old 1,200 px page', () => {
    expect(chartLayout(1881, 230, 10, false).W).toBe(chartLayout(CHART_BOX_MAX, 230, 10, false).W);
  });
  it('a full season wraps onto as many lines as needed', () => {
    const l = chartLayout(1888, left, 82, false);
    expect(l.perLine).toBeLessThan(82);
    expect(left + l.W + l.gap + l.gpWidth).toBeLessThanOrEqual(1888);
  });
  it('heat map (fit): with a long name column at 1,280 px the strips shrink so strips + squares stay in the box', () => {
    const l = chartLayout(1248, 330, 27, false, true);
    expect(330 + l.W + l.gap + l.gpWidth).toBeLessThanOrEqual(1248);
    // without fit the bars keep their 864 px label minimum (the box scrolls instead)
    expect(chartLayout(1248, 330, 27, false).W).toBe(864);
  });
  it('phone keeps the old layout: no gap, 5 per line', () => {
    const l = chartLayout(358, 108, 25, true);
    expect(l).toMatchObject({ gap: 0, perLine: 5 });
  });
});
