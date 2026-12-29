// RK-69 (private build): Compare on a player's page: three ways, two halves on one clock scale, kept in the address.

import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { half, HIM, OTHER, oneScale, threeWays } from './compare.ts';
import { settle, trackErrors } from './helpers.ts';

test('each of the three ways shows two halves on one scale, and the address reopens it', async ({ page }) => {
  test.setTimeout(90_000);
  mkdirSync('screenshots', { recursive: true });
  const errors = trackErrors(page);
  await page.setViewportSize({ width: 1900, height: 950 });
  await threeWays(page, 'rk69');
  expect(errors).toEqual([]);
});

test('the other player follows the first filters until he gets his own; "Show" is for both; Close goes back', async ({ page }) => {
  await page.goto(`${HIM}&v=home`);
  await settle(page);
  await expect(page.getByTestId('game-row').first()).toBeVisible();
  const url = page.url();
  await page.getByTestId('compare-open').click();
  await page.getByTestId('compare-search').fill('adebayo');
  await page.getByTestId('compare-search').press('Enter');
  const [top, below] = [half(page, 1), half(page, 2)];
  await expect(below.getByTestId('selection-label')).toContainText('home games');
  await top.getByTestId('bar-games').getByRole('button', { name: 'Last 10' }).click();
  await expect(below.getByTestId('selection-label')).toContainText('Last 10 home games');
  await below.getByTestId('bar-where').getByRole('button', { name: 'Away' }).click();
  await expect(page).toHaveURL(new RegExp(`cmp=MIA-${OTHER}&cw=10&cv=away`));
  await expect(top.getByTestId('selection-label')).toContainText('Last 10 home games');
  await expect(below.getByTestId('selection-label')).toContainText('Last 10 away games');

  await page.getByTestId('bar-show').getByRole('button', { name: '4th quarter' }).click();
  await expect(page.locator('[data-testid=compare] [data-testid=zoom-axis]')).toHaveCount(2);
  await expect(page.getByTestId('compare-diff')).toContainText('Minutes in the 4th quarter a game');
  await expect(page.getByTestId('compare-diff')).not.toContainText('Q1');
  await oneScale(page);

  // five games first, all on request; a game opens
  await expect(top.getByTestId('compare-row')).toHaveCount(5);
  await top.getByTestId('compare-all').click();
  expect(await top.getByTestId('compare-row').count()).toBeGreaterThan(5);

  await page.getByTestId('compare-close').click();
  await expect(page.getByTestId('compare')).toHaveCount(0);
  await expect(page.getByTestId('game-row').first()).toBeVisible();
  expect(page.url()).toBe(url);
});

test('pointing at a bar says its details; closing a comparison opened by its address keeps the filters', async ({ page }) => {
  await page.goto(`${HIM}&w=10&cmp=self&cw=season`);
  await settle(page);
  await half(page, 2).getByTestId('compare-usual').getByTestId('pl-stint').first().hover();
  await expect(page.getByTestId('readout')).toContainText('Usually on the court: Q');
  await half(page, 2).getByTestId('compare-row').first().getByTestId('pl-stint').first().hover();
  await expect(page.getByTestId('readout')).toContainText('on the floor');
  await page.getByTestId('compare-close').click();
  await expect(page).toHaveURL(/\?s=2026-27&w=10$/);
});
