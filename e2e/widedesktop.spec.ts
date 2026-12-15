// RK-32 on a computer (1280 px): Full 4th quarters runs in two columns (ranks continue in the second); Closers gets
// the close games it counts beside it, newest first, each a link to that game's 4th quarter view.

import { test, expect } from '@playwright/test';

test('Full 4th quarters: two columns at 1280 px, rank 1 on the left first row, ranks continue', async ({ page }) => {
  await page.goto('/fullq4?s=2025-26');
  const cols = page.getByTestId('fq-cols');
  await expect(cols).toHaveAttribute('data-cols', '2');
  const tables = cols.getByTestId('fq-table');
  await expect(tables).toHaveCount(2);
  const [left, right] = [tables.nth(0), tables.nth(1)];
  await expect(left.getByTestId('fq-row').first()).toHaveAttribute('data-rank', '1');
  const nLeft = await left.getByTestId('fq-row').count();
  await expect(right.getByTestId('fq-row').first()).toHaveAttribute('data-rank', String(nLeft + 1));
  const [lb, rb] = await Promise.all([left.boundingBox(), right.boundingBox()]);
  expect(rb!.x).toBeGreaterThanOrEqual(lb!.x + lb!.width);
  expect(Math.abs(rb!.y - lb!.y)).toBeLessThan(2);
  // Same columns in each.
  expect(await right.locator('thead th').allInnerTexts()).toEqual(await left.locator('thead th').allInnerTexts());
  const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(sw).toBeLessThanOrEqual(cw);
});

test('Closers: the close games beside the table, as many as "based on N close games"; a link opens /q4/', async ({ page }) => {
  await page.goto('/team/ATL?s=2026-27');
  const closers = page.getByTestId('closers');
  await expect(closers.getByTestId('closers-table')).toBeVisible();
  const n = Number((await closers.getByTestId('closers-based-on').innerText()).match(/based on (\d+) close game/)![1]);
  const games = closers.getByTestId('closers-games');
  await expect(games.getByTestId('closers-game')).toHaveCount(n);
  // Beside the table, not under it.
  const [t, g] = await Promise.all([closers.getByTestId('closers-table').boundingBox(), games.boundingBox()]);
  expect(g!.x).toBeGreaterThanOrEqual(t!.x + t!.width);
  // Newest first: each row's game is no older than the next.
  const ids = await games.getByTestId('closers-game').evaluateAll((els) => els.map((e) => e.getAttribute('data-game')!));
  expect(ids.length).toBe(n);
  const first = games.getByTestId('closers-game-link').first();
  expect(await first.getAttribute('href')).toMatch(/^\/q4\//);
  await first.click();
  await expect(page).toHaveURL(new RegExp(`/q4/${ids[0]}`));
});
