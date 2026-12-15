// RK-26 on a phone: the keys open with a tap and close with a tap outside; Home's cards come up higher.

import { test, expect } from '@playwright/test';

test('phone: the games list "?" opens on tap with B2B 1, B2B 2 and the busy stretch; a tap outside closes it', async ({ page }) => {
  await page.goto('/game/latest?t=ATL&s=2026-27');
  await page.getByTestId('list-expand').tap();
  await expect(page.getByTestId('list-row').first()).toBeVisible();
  const search = (await page.getByPlaceholder('Opponent (BOS, Celtics)').boundingBox())!;
  const first = (await page.locator('[data-testid=upcoming-row], [data-testid=list-row]').first().boundingBox())!;
  expect(first.y - (search.y + search.height)).toBeLessThanOrEqual(60);
  await page.getByTestId('tag-key-q').tap();
  const key = page.getByTestId('tag-key');
  for (const t of ['B2B 1', 'B2B 2', 'busy stretch']) await expect(key).toContainText(t);
  const box = (await key.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(390);
  await page.getByTestId('game-list').locator('thead').first().tap({ force: true }).catch(() => undefined);
  await page.touchscreen.tap(5, 300);
  await expect(key).toHaveCount(0);
});

test('phone: Home shows its first game card at most 200 px under the games heading; the key opens on tap', async ({ page }) => {
  await page.goto('/?date=2025-11-10');
  await expect(page.getByTestId('dv-game').first()).toBeVisible();
  const title = (await page.getByTestId('home-games-title').boundingBox())!;
  const card = (await page.getByTestId('dv-game').first().boundingBox())!;
  expect(card.y - title.y).toBeLessThanOrEqual(200);
  await page.getByTestId('dv-key-q').tap();
  await expect(page.getByTestId('dv-key')).toContainText("did not play, coach's decision");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.screenshot({ path: 'screenshots/phone-home-key.png' });
});
