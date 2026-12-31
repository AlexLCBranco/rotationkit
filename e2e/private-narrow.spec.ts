// RK-71: every page of the private site at the windows the owner uses (docs/NARROW.md): his 1280 x 1024 monitor, half
// of it, half of the big screen, and two sizes between.

import { expect, test } from '@playwright/test';
import { neverGone, panels, SHARED, walk, WITH_SCROLL_BAR, type NarrowPage, type Size } from './narrow.ts';

const SIZES: Size[] = [[1536, 890], [1366, 890], [1280, 890], [1280, 650], [960, 870], [960, 650], [640, 870], [640, 650]];
const HIM = '/player/MIA/1628389?s=2026-27';
const PAGES: NarrowPage[] = [
  ...SHARED,
  ['Home, my players', '/', '[data-testid=my-player]'],
  ['a player with notes', '/player/MIA/1630558?s=2026-27', '[data-testid=note]'],
  ['a player, the longest name', '/player/OKC/1628983?s=2026-27', '[data-testid=game-row]'],
  ['a player, the 4th quarter only', `${HIM}&show=q4`, '[data-testid=game-row]'],
  ['a comparison', `${HIM}&cmp=MIA-1630558`, '[data-half="2"] [data-testid=compare-row]'],
  ['against himself', `${HIM}&cmp=self&cw=5`, '[data-half="2"] [data-testid=compare-row]'],
  ['one game against the usual', `${HIM}&cmp=game`, '[data-half="2"] [data-testid=compare-usual]'],
  ['Leaders, one night', '/leaders?s=2026-27&date=2026-12-16', '[data-testid=night-row]'],
];

test.use({ launchOptions: WITH_SCROLL_BAR });

for (const p of PAGES)
  test(`fits the owner's windows: ${p[0]}`, async ({ page }) => {
    test.setTimeout(90_000);
    // stars and notes, so those parts are on the pages
    await page.addInitScript(() => {
      localStorage.setItem('rk.watch', '[1630558,1628389,1628983]');
      localStorage.setItem('rk.notes', JSON.stringify({ 1630558: [{ id: 1, text: 'Sits at the start of the 4th when the lead is big, comes back only if it gets close', day: '2026-12-20' }] }));
    });
    await walk(page, p, SIZES);
  });

test('the back-to-back marks stay in the games list beside a game on the small monitor', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 890 });
  await page.goto('/game/0022600348?t=ATL&s=2026-27');
  await expect(page.locator('[data-testid=list-row] .gl-k-b2b .chip-tag').first()).toBeVisible();
});

test("what opens over a page fits the owner's windows", async ({ page }) => {
  test.setTimeout(120_000);
  await panels(page, SIZES);
});

test("names, minutes, scores and readable bars at the owner's windows", async ({ page }) => {
  test.setTimeout(120_000);
  await neverGone(page, SIZES);
});
