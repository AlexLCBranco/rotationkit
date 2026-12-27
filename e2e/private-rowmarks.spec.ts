// RK-46 (private build): each game row of a player's page shows how busy the team was (B2B, 3-in-4, long rest), in a
// column of its own between the box score button and the badges; the bars start at the same x on every row.

import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { expectNoCutText, noSidewaysScroll, settle, trackErrors } from './helpers.ts';
import { nothingMissing } from './notLoadedData.ts';
import { BRUNSON, CHI_B2B } from './rowMarks.ts';

for (const width of [1280, 1900])
  test(`${width} px: chips on the known back-to-back, one column, bars lined up`, async ({ page }) => {
    const errors = trackErrors(page);
    mkdirSync('screenshots', { recursive: true });
    await page.setViewportSize({ width, height: 900 });
    await nothingMissing(page);
    await page.goto(BRUNSON);
    await settle(page);
    const row = page.getByTestId('game-row').filter({ has: page.locator(`a[href*="${CHI_B2B}"]`) });
    await expect(row.getByTestId('tag-b2b2')).toHaveText('B2B 2');
    await expect(row.getByTestId('tag-3in4')).toHaveText('4in6 · 3rd');

    const rows = await page.getByTestId('player-grid').locator('.row').evaluateAll((els) =>
      els.map((r) => {
        const x = (s: string) => r.querySelector(s)?.getBoundingClientRect();
        const chips = r.querySelector('.sched-chips')?.getBoundingClientRect();
        return { strip: x('.strip')!.left, marks: x('.pv-marks')!, when: x('.pv-when')!.right, tags: x('.pv-tags .badge')?.left ?? Infinity, tagsTop: x('.pv-tags .badge')?.top ?? Infinity, chips: chips ? [chips.left, chips.right, chips.bottom] : null };
      }),
    );
    expect(rows.length).toBeGreaterThan(10);
    expect(new Set(rows.map((r) => Math.round(r.strip))).size, 'bars start at one x').toBe(1);
    expect(new Set(rows.map((r) => Math.round(r.marks.left))).size, 'marks start at one x').toBe(1);
    expect(rows.some((r) => !r.chips), 'a game with no mark leaves the column empty').toBe(true);
    for (const r of rows) {
      expect(r.when).toBeLessThanOrEqual(r.marks.left);
      if (!r.chips) continue;
      expect(r.chips[1]).toBeLessThanOrEqual(r.strip);
      // RK-54: under 1500 px the badges stand under the marks, else right of them
      if (width < 1500) expect(r.chips[2]).toBeLessThanOrEqual(r.tagsTop + 1);
      else expect(r.chips[1]).toBeLessThanOrEqual(r.tags);
    }
    // two badges side by side do not touch
    const gaps = await page.locator('.pv-tags').evaluateAll((els) => els.flatMap((e) => [...e.querySelectorAll(':scope > .badges + .badges')].map((c) => c.getBoundingClientRect().left - c.previousElementSibling!.getBoundingClientRect().right)));
    expect(Math.min(...gaps)).toBeGreaterThan(2);
    await noSidewaysScroll(page, 'player page');
    await expectNoCutText(page, 'player page');

    // the same pop-up as on the team's list; its text does not open the row's game
    await row.getByTestId('tag-3in4').hover();
    const pop = page.getByTestId('tif-pop');
    await expect(pop).toContainText('4 games in 6 days');
    await page.screenshot({ path: `screenshots/rk46-row-marks-${width}.png` });
    const url = page.url();
    await pop.click({ position: { x: 4, y: 4 } });
    expect(page.url()).toBe(url);
    expect(errors).toEqual([]);
  });
