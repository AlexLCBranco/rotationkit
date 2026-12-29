// RK-69 (private build) on a phone: the halves stand one over the other and nothing scrolls sideways.

import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { half, HIM, threeWays } from './compare.ts';
import { noSidewaysScroll, settle, trackErrors } from './helpers.ts';

test('the three ways at 390 px: two halves on one scale, no sideways scroll, the address reopens it', async ({ page }) => {
  test.setTimeout(90_000);
  mkdirSync('screenshots', { recursive: true });
  const errors = trackErrors(page);
  await threeWays(page, 'rk69-phone');
  expect(errors).toEqual([]);
});

test('each half has its own folded filters; Close compare goes back to his list', async ({ page }) => {
  await page.goto(`${HIM}&cmp=self&cw=5`);
  await settle(page);
  await expect(half(page, 2).getByTestId('filter-words')).toContainText('Last 5');
  await half(page, 2).getByTestId('filter-line').click();
  await noSidewaysScroll(page, 'open filters');
  await half(page, 2).getByRole('button', { name: 'Away' }).click();
  await expect(page).toHaveURL(/cw=5&cv=away/);
  await expect(half(page, 1).getByTestId('filter-words')).toHaveText(/^Season · All games/);
  await page.getByTestId('compare-close').click();
  await expect(page.getByTestId('game-row').first()).toBeVisible();
  await expect(page).not.toHaveURL(/cmp=/);
});
