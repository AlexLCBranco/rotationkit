// RK-28: nothing on the site is cut with "…" (desktop, 1280 px). The phone half is phone-nocut.spec.ts.

import { test, expect } from '@playwright/test';
import { ATL_GAME, expectNoCutText, NAW, NO_CUT_ROUTES, noSidewaysScroll } from './helpers.ts';

for (const [name, url, tab] of NO_CUT_ROUTES) {
  test(`no cut text: ${name}`, async ({ page }) => {
    await page.goto(url);
    await expect(page.getByTestId('header')).toBeVisible();
    await expect(page.getByText('Loading…')).toHaveCount(0, { timeout: 20_000 });
    await page.waitForLoadState('networkidle');
    if (tab) await page.getByRole('button', { name: tab, exact: true }).click();
    await expectNoCutText(page, name);
    await noSidewaysScroll(page, name);
  });
}

test('the ATL game shows Nickeil Alexander-Walker\'s full name, whole, at 1280 px', async ({ page }) => {
  await page.goto(`/game/${ATL_GAME}?t=ATL&s=2026-27`);
  await page.waitForLoadState('networkidle'); // the chart is drawn again once both game files are in
  const row = page.locator(`[data-testid=game-chart] [data-testid=gc-player-row][data-player="${NAW}"]`);
  const name = row.locator('.gc-name .full');
  await expect(name).toHaveText('Nickeil Alexander-Walker');
  await expect(name).toBeVisible();
  // the whole name lies inside its column (left of the minutes)
  const [n, min] = [(await name.boundingBox())!, (await row.locator('.gc-min').boundingBox())!];
  expect(n.x + n.width).toBeLessThanOrEqual(min.x + 0.5);
  const fits = await name.evaluate((e) => e.parentElement!.parentElement!.scrollWidth <= e.parentElement!.parentElement!.clientWidth + 0.5);
  expect(fits).toBe(true);
});

test('player page: every tag of a game is shown whole on its row', async ({ page }) => {
  await page.goto(`/player/ATL/${NAW}?s=2026-27`);
  const tags = page.getByTestId('pv-tags').first();
  await expect(tags).toBeVisible();
  const cell = page.locator('[data-testid=game-row] .pv-game').first();
  const [c, s] = [(await cell.boundingBox())!, (await page.locator('[data-testid=game-row] .strip').first().boundingBox())!];
  for (const b of await tags.locator('.badge').all()) {
    const bb = (await b.boundingBox())!;
    expect(bb.x + bb.width).toBeLessThanOrEqual(Math.min(c.x + c.width, s.x) + 0.5);
  }
});
