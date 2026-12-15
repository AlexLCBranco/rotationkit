// RK-24 on desktop: Averages' filters stay open; legends sit under the chart (one line each), never between the page
// title and the chart; the game chart's switches are in ⚙ Settings.

import { expect, test } from '@playwright/test';
import { openSettings, settle } from './helpers.ts';

test('Averages: the filters are visible without a click', async ({ page }) => {
  await page.goto('/team/ATL?s=2026-27');
  await settle(page);
  await expect(page.getByTestId('filter-line')).toHaveCount(0);
  await expect(page.getByRole('group', { name: 'Game window' }).getByRole('button', { name: 'Last 10' })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Rest' })).toBeVisible();
  await expect(page.getByTestId('ww-mode')).toBeVisible();
});

test('no legend between the page title and the chart; each legend is one line under it', async ({ page }) => {
  await page.goto('/team/ATL?s=2026-27');
  await settle(page);
  const chart = (await page.getByTestId('pattern-chart').boundingBox())!;
  const title = (await page.getByTestId('team-block').locator('h2').boundingBox())!;
  const legend = page.getByTestId('view-legend');
  const typical = (await legend.getByTestId('typical-legend').boundingBox())!;
  expect(typical.y).toBeGreaterThanOrEqual(chart.y + chart.height - 1);
  expect(title.y + title.height).toBeLessThanOrEqual(chart.y);
  // one line each: no taller than one line of text (13 px font)
  for (const part of await legend.locator('.legend-part').all()) expect((await part.boundingBox())!.height).toBeLessThan(26);
  for (const v of ['Heat map', 'Game by game']) {
    await page.getByRole('group', { name: 'Pattern view' }).getByRole('button', { name: v }).click();
    const box = (await page.locator('[data-testid=team-grid], [data-testid=game-by-game]').first().boundingBox())!;
    expect((await legend.boundingBox())!.y).toBeGreaterThanOrEqual(box.y + box.height - 1);
  }
  await page.goto('/game/0022500020?t=IND&s=2025-26');
  await settle(page);
  const g = (await page.getByTestId('game-chart').boundingBox())!;
  const t = (await page.getByTestId('trouble-legend').boundingBox())!;
  expect(t.y).toBeGreaterThanOrEqual(g.y + g.height - 1);
  expect(t.height).toBeLessThan(26);
  await expect(page.getByTestId('chart-hint')).toContainText('Hover a row for both lineups');
  await expect(page.locator('.gc-controls')).toHaveCount(0);
});

test('game page: Foul trouble colors, Usual, Compact and the readout options are in ⚙ Settings', async ({ page }) => {
  await page.goto('/game/0022500020?t=IND&s=2025-26');
  await settle(page);
  await expect(page.getByTestId('readout-settings')).toHaveText('⚙ Settings');
  await expect(page.getByTestId('compact-toggle')).toHaveCount(0);
  await openSettings(page);
  const panel = page.getByTestId('readout-settings-panel');
  for (const name of ['Foul trouble colors', /^Usual/, 'Compact (both teams)', /^Both teams$/, 'Hovered player’s team only', /^Off$/, 'Stint details', 'Foul counts', 'Points on the bars']) {
    await expect(panel.getByLabel(name)).toBeVisible();
  }
  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
});
