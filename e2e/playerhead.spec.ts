// RK-30 on a computer: the player page starts with the player (photo, full name as the first heading, team logo +
// name linking to its Averages), above every filter; the readout line keeps only the readout.

import { test, expect } from '@playwright/test';

test('player page: the first heading is his full name, above the first filter', async ({ page }) => {
  await page.goto('/player/ATL/1630552?s=2026-27');
  await expect(page.getByTestId('player-grid')).toBeVisible();
  const head = page.getByTestId('player-head');
  await expect(head.locator('.headshot')).toHaveCount(1);
  const first = page.locator('main h1, .page h1').first();
  await expect(first).toHaveAttribute('data-testid', 'player-title');
  await expect(first).toContainText('Jalen Johnson');
  // Team logo + full name, a link to the team's Averages.
  const team = head.getByTestId('team-link');
  await expect(team).toContainText('Atlanta Hawks');
  await expect(team.locator('.logo, .logo-fallback')).toHaveCount(1);
  expect(await team.getAttribute('href')).toMatch(/^\/team\/ATL\?/);
  // Above the season row and the first filter.
  const [h, rows, filters] = await Promise.all([head.boundingBox(), page.getByTestId('page-rows').boundingBox(), page.getByTestId('filter-chips').boundingBox()]);
  expect(h!.y + h!.height).toBeLessThanOrEqual(rows!.y + 1);
  expect(h!.y + h!.height).toBeLessThanOrEqual(filters!.y + 1);
  // The readout line keeps only the readout.
  await expect(page.getByTestId('player-bar').getByTestId('player-title')).toHaveCount(0);
  await expect(page.getByTestId('player-bar')).not.toContainText('Jalen Johnson');
});
