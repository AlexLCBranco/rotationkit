// RK-28 on a phone (390 px): nothing is cut with "…", no page scrolls sideways, long names wrap.

import { test, expect } from '@playwright/test';
import { ATL_GAME, expectNoCutText, NAW, NO_CUT_ROUTES, noSidewaysScroll } from './helpers.ts';

for (const [name, url, tab] of NO_CUT_ROUTES) {
  test(`phone: no cut text: ${name}`, async ({ page }) => {
    await page.goto(url);
    await expect(page.getByTestId('header')).toBeVisible();
    await expect(page.getByText('Loading…')).toHaveCount(0, { timeout: 20_000 });
    await page.waitForLoadState('networkidle');
    if (tab) await page.getByRole('button', { name: tab, exact: true }).tap();
    await expectNoCutText(page, name);
    await noSidewaysScroll(page, name);
  });
}

test('phone: Home cards: a long name wraps and the two teams\' five rows stay level', async ({ page }) => {
  await page.goto('/?date=2026-12-12&s=2026-27');
  const cards = page.getByTestId('dv-game');
  await expect(cards.first()).toBeVisible();
  await page.waitForLoadState('networkidle');
  let wrapped = 0;
  for (const card of await cards.all()) {
    const sides = card.getByTestId('dv-side');
    if ((await sides.first().getByTestId('dv-closer').count()) === 0) continue;
    const tops = await Promise.all([0, 1].map((i) => sides.nth(i).getByTestId('dv-closer').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)))));
    expect(tops[0], 'same rows on both sides').toEqual(tops[1]);
    wrapped += await card.locator('.fq-name').evaluateAll((els) => els.filter((e) => e.getClientRects().length > 1 || e.getBoundingClientRect().height > 24).length);
  }
  expect(wrapped, 'at least one long name on two lines that day').toBeGreaterThan(0);
});

test('phone: player page puts the game\'s tags on a second line, whole', async ({ page }) => {
  await page.goto(`/player/ATL/${NAW}?s=2026-27`);
  const row = page.locator('[data-testid=game-row] .pv-game').filter({ has: page.locator('.badge') }).first();
  await expect(row).toBeVisible();
  const [when, tags] = [(await row.locator('.pv-when').boundingBox())!, (await row.getByTestId('pv-tags').boundingBox())!];
  expect(tags.y).toBeGreaterThanOrEqual(when.y + when.height - 1);
  await expectNoCutText(page, 'player');
});

test('phone: the breadcrumb drops its earliest parts first and keeps the last whole', async ({ page }) => {
  await page.goto(`/game/${ATL_GAME}?t=ATL&s=2026-27`);
  const crumbs = page.getByTestId('crumb');
  await expect(crumbs.last()).toBeVisible();
  await expect(crumbs.last()).toHaveText(/Whole game/);
  const vis = await crumbs.evaluateAll((els) => els.map((e) => getComputedStyle(e).display !== 'none'));
  expect(vis.at(-1)).toBe(true);
  expect(vis.slice(vis.indexOf(true)).every(Boolean)).toBe(true);
  // every part shown lies inside the screen and is whole
  const out = await crumbs.evaluateAll((els) => els.filter((e) => getComputedStyle(e).display !== 'none' && (e.getBoundingClientRect().right > innerWidth || e.scrollWidth > e.clientWidth + 0.5)).length);
  expect(out).toBe(0);
});
