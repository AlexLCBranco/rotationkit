// RK-17 (desktop): the Team column of By day's leaders, Leaders and Full Q4 shows the team's logo (labelled with its
// name) instead of a colour block; the three letters stay a team link; rows keep today's height.

import { test, expect } from '@playwright/test';
import { checkTeamCells, ROW_HEIGHT_BEFORE_RK17, TEAM_TABLES, trackErrors } from './helpers.ts';

for (const [what, url, rowId] of TEAM_TABLES) {
  test(`${what}: team logo in every Team cell, no colour block, same row height`, async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto(url);
    await checkTeamCells(page, rowId, ROW_HEIGHT_BEFORE_RK17.desktop);
    expect(errors).toEqual([]);
  });
}

test('a logo that cannot load falls back to the colour block, still labelled', async ({ page }) => {
  await page.route('https://cdn.nba.com/logos/**', (r) => r.abort());
  await page.goto(TEAM_TABLES[1]![1]);
  await expect(page.getByTestId('leaders-row').first()).toBeVisible();
  await expect(page.locator('.team-cell-fallback').first()).toBeVisible();
  await expect(page.locator('.team-cell-logo img')).toHaveCount(0);
  await checkTeamCells(page, 'leaders-row', ROW_HEIGHT_BEFORE_RK17.desktop);
});

// 2026-12-15: on GitHub's runners cdn.nba.com logos fail after a moment. The fallback took more room than the logo
// (game title +10 px per logo, team picker button −22 px), so the title wrapped and the page jumped.
test('a logo that fails late takes exactly the logo\'s box: nothing moves', async ({ page }) => {
  await page.route('https://cdn.nba.com/logos/**', async (r) => {
    await new Promise((res) => setTimeout(res, 300));
    await r.abort();
  });
  await page.addInitScript(() => {
    (window as unknown as { __cls: number }).__cls = 0;
    new PerformanceObserver((l) => {
      for (const e of l.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) if (!e.hadRecentInput) (window as unknown as { __cls: number }).__cls += e.value;
    }).observe({ type: 'layout-shift', buffered: true });
  });
  await page.goto('/game/0022500081?t=ORL&s=2025-26');
  await expect(page.locator('.game-title .team-cell-fallback')).toHaveCount(2);
  for (const b of await page.locator('.game-title .team-cell-fallback').all()) expect(await b.boundingBox()).toMatchObject({ width: 30, height: 30 });
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => (window as unknown as { __cls: number }).__cls)).toBeLessThan(0.05);
  await page.goto('/team/ATL?s=2026-27');
  await expect(page.getByTestId('team-picker-button').locator('.logo-fallback')).toBeVisible();
  expect(await page.getByTestId('team-picker-button').locator('.logo-fallback').boundingBox()).toMatchObject({ width: 22, height: 22 });
});
