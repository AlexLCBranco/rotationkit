// RK-39 on a phone: the three numbers fold into one line under each game row; no sideways scroll.

import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { noSidewaysScroll } from './helpers.ts';

test('Castle without Fox and Harper: "pts · reb · ast" line under each row, averages line; no sideways scroll', async ({ page }) => {
  mkdirSync('screenshots', { recursive: true });
  await page.goto('/player/SAS/1642264?s=2026-27&p=1628368,1642844&m=without');
  const rows = page.getByTestId('game-row');
  await expect(rows.first()).toBeVisible();
  await expect(page.getByTestId('pv-statline').first()).toBeVisible();
  await expect(page.getByTestId('pv-statline').first()).toHaveText(/^\d+ pts · \d+ reb · \d+ ast$/);
  await expect(page.getByTestId('pv-pts').first()).toBeHidden();
  await expect(page.getByTestId('player-averages')).toBeVisible();
  await noSidewaysScroll(page, 'player page');
  await page.screenshot({ path: 'screenshots/phone-rk39-player-line.png', fullPage: true });
});
