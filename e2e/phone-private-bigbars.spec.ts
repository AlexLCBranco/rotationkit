// RK-45 on the phone (private build): the same phone layout with bars twice as tall; no sideways scroll.

import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { noSidewaysScroll, settle } from './helpers.ts';

test('phone: taller bars, the numbers line under each row, no sideways scroll', async ({ page }) => {
  mkdirSync('screenshots', { recursive: true });
  await page.goto('/player/WAS/1629027?s=2026-27');
  await settle(page);
  await expect(page.getByTestId('game-row').first()).toBeVisible();
  const h = (await page.getByTestId('player-grid').locator('.track').first().boundingBox())!.height;
  expect(h).toBeGreaterThanOrEqual(44); // 22 before
  await expect(page.getByTestId('pv-statline').first()).toBeVisible();
  await expect(page.getByTestId('player-table')).toHaveCount(0);
  await expect(page.getByTestId('player-avg-top')).toHaveCount(1); // RK-54: the one average line, here too
  await noSidewaysScroll(page, 'player page');
  await page.getByTestId('player-grid').scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'screenshots/phone-rk45-big-bars.png' });
});
