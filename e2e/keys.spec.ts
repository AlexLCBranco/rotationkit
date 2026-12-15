// RK-26: the tag explanations over the games list and Home's key sit behind one small "?" (hover on a computer).

import { test, expect } from '@playwright/test';

test('games list: the first row starts at most 60 px under the opponent box; hovering the "?" explains the tags', async ({ page }) => {
  await page.goto('/game/latest?t=ATL&s=2026-27');
  await expect(page.getByTestId('list-row').first()).toBeVisible();
  await expect(page.getByTestId('tag-legend')).toHaveCount(0);
  const search = (await page.getByPlaceholder('Opponent (BOS, Celtics)').boundingBox())!;
  const first = (await page.locator('[data-testid=upcoming-row], [data-testid=list-row]').first().boundingBox())!;
  expect(first.y - (search.y + search.height)).toBeLessThanOrEqual(60);
  await page.getByTestId('tag-key-q').hover();
  const key = page.getByTestId('tag-key');
  await expect(key).toBeVisible();
  for (const t of ['B2B 1', 'B2B 2', 'busy stretch', 'days of rest']) await expect(key).toContainText(t);
  // The pointer can move into it and use its link to the help page's "Schedule tags" part.
  await page.getByTestId('tag-key-help').click();
  await expect(page).toHaveURL(/\/help\?sec=schedule/);
});

test('Home: the key is one "?" line; the first game card starts at most 200 px under the games heading', async ({ page }) => {
  await page.goto('/?date=2025-11-10');
  await expect(page.getByTestId('dv-game').first()).toBeVisible();
  await expect(page.getByTestId('dv-key')).toHaveCount(0);
  const title = (await page.getByTestId('home-games-title').boundingBox())!;
  const card = (await page.getByTestId('dv-game').first().boundingBox())!;
  expect(card.y - title.y).toBeLessThanOrEqual(200);
  await page.getByTestId('dv-key-q').hover();
  await expect(page.getByTestId('dv-key')).toContainText('played the whole 4th quarter');
  await expect(page.getByTestId('dv-key')).toContainText('B2B 2');
});
