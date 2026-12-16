// RK-36: copy as picture: the picture's size (nothing cut, at least 2× sharp) and its title line.
import { describe, expect, it } from 'vitest';
import { CHART } from '../src/domain/config.ts';
import { capturePixelRatio, COPY_PIXEL_RATIO, MAX_CANVAS_SIDE, pictureSize } from '../src/components/copyAsImage.ts';
import { gameCopyTitle, playerCopyTitle } from '../src/domain/copyTitle.ts';
import { GAUNTLET_DAY_TYPE, gauntletDayText, parseGauntletDay } from '../src/domain/gauntletDay.ts';

/** A team chart box of `n` player rows (each row: label lane, bar, bottom lane) under a 52 px team head and an axis
 *  row, 1,240 px wide on screen inside a 900 px wide scroll box: what the copy measures. */
const chartBox = (n: number) => {
  const row = CHART.laneTopPx + CHART.barPx + CHART.laneBottomPx;
  const height = 52 + 30 + n * row;
  return { rows: n, row, box: { width: 900, height: Math.min(height, 400), scrollWidth: 1240, scrollHeight: height } };
};

describe('copy as picture (RK-36)', () => {
  for (const n of [9, 15]) {
    it(`a chart with ${n} players: the whole chart, every row, 4× sharp`, () => {
      const { box, row } = chartBox(n);
      const p = pictureSize(box);
      expect(p.ratio).toBe(COPY_PIXEL_RATIO);
      expect(p.width).toBe(1240 * 4); // never cut on the right, even when the box scrolls sideways on screen
      expect(p.height).toBe(box.scrollHeight * 4); // never cut at the bottom
      expect(p.height / p.ratio).toBeGreaterThanOrEqual(52 + 30 + n * row);
    });
  }
  it('a huge block lowers its sharpness instead of failing, never below 2×', () => {
    expect(capturePixelRatio(5000, 2000, 4)).toBeCloseTo(MAX_CANVAS_SIDE / 5000);
    expect(capturePixelRatio(5000, 2000, 4)).toBeGreaterThanOrEqual(2);
  });
  it('the title line: teams, score, date, final', () => {
    const g = { date: '2026-12-12', periods: 4, away: { tri: 'MIL', score: 103 }, home: { tri: 'MEM', score: 136 } };
    expect(gameCopyTitle(g)).toBe('MIL 103 @ MEM 136 · Dec 12, 2026 · Final');
    expect(gameCopyTitle({ ...g, periods: 5 }, 'Rotation')).toBe('Rotation · MIL 103 @ MEM 136 · Dec 12, 2026 · Final/OT');
    expect(gameCopyTitle({ ...g, periods: 6 })).toMatch(/Final\/2OT$/);
    expect(playerCopyTitle('Paolo Banchero', 'Orlando Magic', '2026-27', ['2026-12-14', '2026-10-22'])).toBe('Paolo Banchero · Orlando Magic · 2026-27 · 2 games, Oct 22, 2026 – Dec 14, 2026');
  });
  it("the gauntlet's day entry (calendarkit CK-76's format)", () => {
    expect(GAUNTLET_DAY_TYPE).toBe('web application/x-gauntlet-day');
    expect(parseGauntletDay(gauntletDayText('2026-12-15', 'rotation'))).toEqual({ gauntlet: 'day', v: 1, day: '2026-12-15', what: 'rotation' });
  });
});
