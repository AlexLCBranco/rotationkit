// RK-18 (desktop): a team's games list runs newest first. ATL 2026-27: the first row is its latest game, the last row
// its opener; the latest is selected and in view without a scroll; ◀ / ▶ still move one game back / forward in time.

import { test, expect } from '@playwright/test';
import { index } from './helpers.ts';

const S = '2026-27';
const atl = index(S)
  .filter((e) => e.home === 'ATL' || e.away === 'ATL')
  .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id)); // oldest first

test('ATL: latest game on top, the opener at the bottom, latest selected and in view', async ({ page }) => {
  await page.goto(`/game/latest?t=ATL&s=${S}`);
  const rows = page.getByTestId('list-row');
  await expect(rows).toHaveCount(atl.length);
  expect(await rows.evaluateAll((els) => els.map((e) => e.getAttribute('data-id')))).toEqual(atl.map((e) => e.id).reverse());
  await expect(rows.first()).toHaveAttribute('data-id', atl.at(-1)!.id);
  await expect(rows.last()).toHaveAttribute('data-id', atl[0]!.id);
  await expect(rows.first()).toHaveAttribute('aria-selected', 'true');
  const box = (await page.getByTestId('game-list-rows').boundingBox())!;
  const r = (await rows.first().boundingBox())!;
  expect(r.y).toBeGreaterThanOrEqual(box.y);
  expect(r.y + r.height).toBeLessThanOrEqual(Math.min(box.y + box.height, 900) + 1);
});

test('ATL: ◀ is the older game, ▶ the newer one; ↑ / ↓ follow the list as drawn', async ({ page }) => {
  const mid = atl[10]!;
  await page.goto(`/game/${mid.id}?t=ATL&s=${S}`);
  await expect(page.getByTestId('game-count')).toHaveText(`Game 11 of ${atl.length} · ${S}`);
  await page.getByTestId('prev-game').click();
  await expect(page).toHaveURL(new RegExp(`/game/${atl[9]!.id}\\?`));
  await expect(page.getByTestId('game-count')).toHaveText(`Game 10 of ${atl.length} · ${S}`);
  await page.getByTestId('next-game').click();
  await page.getByTestId('next-game').click();
  await expect(page).toHaveURL(new RegExp(`/game/${atl[11]!.id}\\?`));
  // The row above a game is the newer one.
  const sel = page.locator('[data-testid=list-row][aria-selected=true]');
  const above = page.locator(`[data-testid=list-row][data-id="${atl[12]!.id}"]`);
  expect((await above.boundingBox())!.y).toBeLessThan((await sel.boundingBox())!.y);
  await page.getByTestId('game-list-rows').focus();
  await page.keyboard.press('ArrowUp');
  await expect(page).toHaveURL(new RegExp(`/game/${atl[12]!.id}\\?`));
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(page).toHaveURL(new RegExp(`/game/${atl[10]!.id}\\?`));
});
