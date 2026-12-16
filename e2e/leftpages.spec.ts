// RK-37: pages start at the left; on a team page the "Games" squares never sit over the chart (Typical stints,
// Heat map, Game by game) at 1,280, 1,536 and 1,920 px, and at 1,920 px each player's squares are one line.

import { test, expect, type Page } from '@playwright/test';
import { CURRENT, index } from './helpers.ts';

// The team with the most regular-season games so far (25+), read from the data.
const counts = new Map<string, number>();
for (const e of index(CURRENT).filter((e) => e.id.startsWith('002'))) for (const t of [e.home, e.away]) counts.set(t, (counts.get(t) ?? 0) + 1);
const [TEAM, GAMES] = [...counts].sort((a, b) => b[1] - a[1])[0]!;

/** Smallest horizontal distance from any bar / strip / label to the squares (or a game's MIN) of the same row. */
const minGap = (page: Page) =>
  page.evaluate(() => {
    let min = Infinity;
    let rows = 0;
    const block = document.querySelector('[data-testid="team-block"]')!;
    for (const row of block.querySelectorAll('[data-testid="player-row"] > .gc-row, [data-testid="player-row"].gc-row, .tp-row[data-testid="player-row"], [data-testid="gbg-strip"]')) {
      const right = row.querySelector('[data-testid="game-squares"], [data-testid="gbg-min"]');
      if (!right) continue;
      const r = right.getBoundingClientRect();
      for (const bar of row.querySelectorAll('.gc-bar, .gc-label, svg.heat, .gbg-bar')) {
        const b = bar.getBoundingClientRect();
        if (b.width === 0 || b.bottom <= r.top || b.top >= r.bottom) continue; // not on the same line
        min = Math.min(min, r.left - b.right);
      }
      rows++;
    }
    return { min, rows };
  });

test(`${TEAM} (${GAMES} games): the squares never cover a bar; pages start at the left`, async ({ page }) => {
  expect(GAMES).toBeGreaterThanOrEqual(25);
  for (const width of [1280, 1536, 1920]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto(`/team/${TEAM}?s=${CURRENT}&w=0`);
    const block = page.getByTestId('team-block').first();
    await expect(block.getByTestId('game-square').first()).toBeVisible();
    for (const tab of ['Typical stints', 'Heat map', 'Game by game']) {
      await block.getByRole('button', { name: tab }).click();
      await expect(block.getByTestId('game-square').first()).toBeVisible();
      const { min, rows } = await minGap(page);
      expect(rows, `${width} px ${tab}: rows checked`).toBeGreaterThan(5);
      expect(min, `${width} px ${tab}: gap between the last bar and the squares`).toBeGreaterThanOrEqual(12);
      // The chart box never scrolls sideways at these widths (nothing hidden under the squares).
      const scroll = await block.locator('.gc-box, .tp-grid').first().evaluate((e) => e.scrollWidth - e.clientWidth);
      expect(scroll, `${width} px ${tab}`).toBeLessThanOrEqual(0);
    }
    if (width === 1920) {
      // Every player's squares on one line (one square high).
      await block.getByRole('button', { name: 'Typical stints' }).click();
      const heights = await block.getByTestId('game-squares').evaluateAll((els) => els.map((e) => (e as HTMLElement).clientHeight - 8));
      for (const h of heights) expect(h).toBeLessThanOrEqual(10);
      // The page's first content pixel is near the left edge (not centred).
      const left = await page.getByTestId('page-rows').evaluate((e) => e.getBoundingClientRect().left);
      expect(left).toBeLessThanOrEqual(24);
      for (const url of ['/help', '/leaders?s=2026-27', `/player/${TEAM}/0?s=${CURRENT}`]) {
        await page.goto(url);
        const x = await page.locator('.page').first().evaluate((e) => e.getBoundingClientRect().left);
        expect(x, url).toBeLessThanOrEqual(24);
      }
    }
  }
});
