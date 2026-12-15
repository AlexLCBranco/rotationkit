// RK-20 on a phone (Pixel 7): Home at the bare address, the teams behind "Pick a team", the first game card on the
// first screen (390 × 844), no sideways scroll, screenshot.

import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { CURRENT, index, noSidewaysScroll, settle, trackErrors } from './helpers.ts';

test('phone: Home with a remembered team; first game card on the first screen; no sideways scroll', async ({ page }, info) => {
  const errors = trackErrors(page);
  await page.addInitScript(() => {
    localStorage.setItem('rk.team', 'ORL');
    localStorage.setItem('rk.recent', JSON.stringify([{ id: 1631094, name: 'Paolo Banchero', team: 'ORL', season: '2025-26' }]));
  });
  await page.goto('/');
  await settle(page);
  await expect(page).toHaveURL(/:\d+\/$/);
  await expect(page.getByTestId('home-top')).toBeVisible();
  await expect(page.getByTestId('home-back-team')).toContainText('Orlando Magic');
  await expect(page.getByTestId('home-back-player')).toContainText('Paolo Banchero');
  await expect(page.getByTestId('where-tabs').getByRole('button').first()).toHaveText('Home');
  const card = page.getByTestId('dv-game').first();
  await expect(card).toBeVisible();
  expect(await card.evaluate((e) => e.getBoundingClientRect().top + scrollY)).toBeLessThan(844);
  await noSidewaysScroll(page, 'home');
  mkdirSync('screenshots', { recursive: true });
  await page.screenshot({ path: `screenshots/home-${info.project.name}.png`, fullPage: true });
  // the 30 teams sit behind one button; a pick opens that team's latest game
  await page.getByTestId('home-team-picker-button').tap();
  await expect(page.getByTestId('home-team-picker-panel').locator('.tpk-team')).toHaveCount(30);
  await page.getByTestId('home-team-picker-panel').locator('[data-value="DEN"]').tap();
  const den = index(CURRENT).filter((e) => e.home === 'DEN' || e.away === 'DEN').at(-1)!;
  await expect(page).toHaveURL(new RegExp(`/game/${den.id}\\?.*t=DEN`));
  expect(errors).toEqual([]);
});

test('phone: the search box finds a team', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('home-search-input').tap();
  await page.getByTestId('home-search-input').fill('bos');
  await page.getByTestId('home-search-input').press('Enter');
  await expect(page).toHaveURL(/\/game\/\d+\?.*t=BOS/);
});
