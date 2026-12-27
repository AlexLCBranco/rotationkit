// RK-50 on the phone (private build): one night as three things per line, the rest behind a tap; no sideways scroll.

import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { CURRENT, expectNoCutText, noSidewaysScroll, settle, trackErrors } from './helpers.ts';
import { nothingMissing } from './notLoadedData.ts';

test('phone: the averages have no dots chart either (RK-51), one table, no sideways scroll', async ({ page }) => {
  await page.goto(`/leaders?s=${CURRENT}&w=season`);
  await settle(page);
  await expect(page.getByTestId('leaders-row').first()).toBeVisible();
  await expect(page.getByTestId('leaders-scatter')).toHaveCount(0);
  await expect(page.getByTestId('leaders-cols')).toHaveAttribute('data-cols', '1');
  await noSidewaysScroll(page, 'Leaders, season');
  await page.screenshot({ path: 'screenshots/phone-rk51-season.png' });
});

test('phone: Leaders on one night', async ({ page }) => {
  mkdirSync('screenshots', { recursive: true });
  const errors = trackErrors(page);
  await nothingMissing(page);
  await page.goto(`/leaders?s=${CURRENT}`);
  await settle(page);
  await expect(page.getByTestId('night-row')).toHaveCount(25);
  await expect(page.getByTestId('night-usual').first()).toHaveText(/^(usually \d+:\d\d|new)$/);
  // the table fits: nothing of it lies outside the screen
  const box = (await page.getByTestId('night-table').boundingBox())!;
  expect(box.x + box.width).toBeLessThanOrEqual(390);
  const row = page.getByTestId('night-row').first();
  await row.locator('strong').tap();
  await expect(page.getByTestId('night-extra')).toContainText('PTS/12');
  await expect(page.getByTestId('night-extra')).toContainText('USG%');
  await page.screenshot({ path: 'screenshots/phone-rk50-leaders.png' });
  await row.locator('strong').tap();
  await expect(page.getByTestId('night-extra')).toHaveCount(0);
  await page.getByTestId('night-show-all').tap();
  expect(await page.getByTestId('night-row').count()).toBeGreaterThan(25);
  await noSidewaysScroll(page, 'Leaders');
  await expectNoCutText(page, 'Leaders');
  await page.getByTestId('ln-prev').tap();
  await expect(page).toHaveURL(/date=/);
  await noSidewaysScroll(page, 'Leaders, another day');
  await page.getByTestId('night-game-link').first().tap();
  await expect(page).toHaveURL(/\/q4\//);
  expect(errors).toEqual([]);
});
