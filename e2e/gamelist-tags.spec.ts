// RK-25: a team's games list has one line per game, every kind of tag in its own column, nothing cut with "…".

import { test, expect, type Page } from '@playwright/test';

// every tag column has room (RK-71: at 1280 px the list gives the last ones up for the game)
test.use({ viewport: { width: 1600, height: 900 } });

const open = async (page: Page, w?: number) => {
  await page.goto('/game/latest?t=ATL&s=2026-27');
  await page.evaluate((w) => (w ? localStorage.setItem('rk.listWidth', String(w)) : localStorage.removeItem('rk.listWidth')), w);
  await page.reload();
  await expect(page.getByTestId('list-row').first()).toBeVisible();
};

/** Elements in the list whose text is cut with an ellipsis. */
const cut = (page: Page) =>
  page.getByTestId('game-list').evaluate((list) =>
    [...list.querySelectorAll<HTMLElement>('*')].filter((e) => getComputedStyle(e).textOverflow === 'ellipsis' && e.scrollWidth > e.clientWidth).map((e) => e.textContent),
  );

test('ATL 2026-27: every finished game is one line of the same height; dates have no year; nothing is cut', async ({ page }) => {
  await open(page);
  const heights = await page.getByTestId('list-row').evaluateAll((rows) => [...new Set(rows.map((r) => Math.round(r.getBoundingClientRect().height)))]);
  expect(heights).toHaveLength(1);
  expect(heights[0]).toBeLessThan(32);
  const dates = await page.locator('[data-testid=list-row] .gl-date').allTextContents();
  for (const d of dates) expect(d).toMatch(/^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{1,2}$/);
  expect(await cut(page)).toEqual([]);
  expect(await page.getByTestId('game-list').innerText()).not.toContain('…');
});

test('ATL 2026-27: each kind of tag sits in its own column, one left edge per kind; two TV / Cup tags side by side', async ({ page }) => {
  await open(page);
  const edges = async (sel: string) => [...new Set(await page.locator(`[data-testid=list-row] ${sel}`).evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().left))))];
  expect(await edges('.gl-k-b2b .chip-tag')).toHaveLength(1);
  expect(await edges('[data-testid=tag-3in4]')).toHaveLength(1);
  expect(await edges('.gl-k-tv .bc-tags')).toHaveLength(1);
  // Back-to-back left of the stretch, left of TV / Cup, left of rest days.
  const [b2b, st, tv, rest] = await Promise.all(['.gl-k-b2b .chip-tag', '[data-testid=tag-3in4]', '.gl-k-tv .bc-tags', '[data-testid=tag-rest]'].map((s) => edges(s)));
  expect(b2b![0]!).toBeLessThan(st![0]!);
  expect(st![0]!).toBeLessThan(tv![0]!);
  expect(tv![0]!).toBeLessThan(rest![0]!);
  // A game with "Amazon" + "CUP KO": both in the TV / Cup cell, on one line, inside it.
  const two = page.locator('[data-testid=list-row] .gl-k-tv').filter({ has: page.getByTestId('cup-tag') }).filter({ has: page.getByTestId('tv-tag') }).first();
  await expect(two).toBeVisible();
  const [a, b, cell] = await Promise.all([two.getByTestId('tv-tag').boundingBox(), two.getByTestId('cup-tag').boundingBox(), two.boundingBox()]);
  expect(Math.abs(a!.y - b!.y)).toBeLessThan(2);
  expect(b!.x + b!.width).toBeLessThanOrEqual(cell!.x + cell!.width + 0.5);
});

test('ATL 2026-27: at the narrowest width, no tag is partly shown', async ({ page }) => {
  await open(page, 1);
  const r = await page.getByTestId('game-list').evaluate((list) => {
    const box = list.getBoundingClientRect();
    const tags = [...list.querySelectorAll('.gl-k .chip-tag, .gl-k .chip-tif, .gl-k .badge, .gl-k .rest-days')];
    return tags.filter((t) => getComputedStyle(t).visibility !== 'hidden' && t.getBoundingClientRect().width > 0 && t.getBoundingClientRect().left < box.right).length;
  });
  expect(r).toBe(0);
  expect(await cut(page)).toEqual([]);
});
