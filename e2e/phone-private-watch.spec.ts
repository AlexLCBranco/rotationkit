// RK-58 (private build): the watchlist on a phone.

import { test, expect } from '@playwright/test';
import { settle } from './helpers.ts';
import { PAGE, starRoundTrip } from './mine.ts';

test('a star on his page puts him on Home and in the switch of Leaders; the file brings him back', async ({ page }) => starRoundTrip(page, 'rk58-phone'));

test('the roster on a phone shows its stars without a hover', async ({ page }) => {
  await page.goto(PAGE);
  await settle(page);
  await page.getByTestId('roster-toggle').tap();
  const star = page.getByTestId('roster-player').first().getByTestId('star');
  await expect(star).toHaveCSS('opacity', '1');
  await star.tap();
  await expect(star).toHaveAttribute('data-on', '1');
});
