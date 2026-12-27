// RK-53 on the phone (private build): "Show" is the first group of the folded filters; no sideways scroll when zoomed.

import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { CURRENT, noSidewaysScroll, settle } from './helpers.ts';

test('phone: Show is in the folded filters and zooms the rows', async ({ page }) => {
  mkdirSync('screenshots', { recursive: true });
  await page.goto(`/player/MIA/1630558?s=${CURRENT}`);
  await settle(page);
  await page.getByTestId('filter-line').tap();
  await expect(page.getByTestId('filter-chips').locator('.seg').first().getByRole('button')).toHaveText(['Whole game', '2nd half', '4th quarter']);
  await page.getByTestId('bar-show').getByRole('button', { name: '4th quarter' }).tap();
  await expect(page.getByTestId('filter-chips')).toHaveCount(0); // folded again
  await expect(page.getByTestId('filter-words')).toContainText('Only the 4th quarter');
  await expect(page).toHaveURL(/show=q4/);
  await expect(page.getByTestId('min-head')).toHaveText('4th quarter min');
  await noSidewaysScroll(page, 'player page, 4th quarter');
  await page.getByTestId('player-grid').scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'screenshots/phone-rk53-q4.png' });
});
