// RK-24 on a phone: the chart is on the first screen; filters fold into one line; legends and hints sit behind "?";
// the chart's switches live in ⚙ Settings and keep their saved values.

import { expect, test, type Page } from '@playwright/test';
import { noSidewaysScroll, openSettings, settle, trackErrors } from './helpers.ts';

const GAME = '/game/0022500020?t=IND&s=2025-26';
const AVERAGES = '/team/ATL?s=2026-27';
const top = (page: Page, sel: string) => page.locator(sel).first().evaluate((e) => e.getBoundingClientRect().top + scrollY);

test('phone: the first chart row starts by 480 px on a game page and by 400 px on Averages', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto(GAME);
  await settle(page);
  await expect(page.getByTestId('gc-player-row').first()).toBeVisible();
  expect(await top(page, '[data-testid=gc-player-row]')).toBeLessThanOrEqual(480);
  await noSidewaysScroll(page, 'game');
  await page.screenshot({ path: 'screenshots/phone-chartfirst-game.png' });
  await page.goto(AVERAGES);
  await settle(page);
  await expect(page.getByTestId('player-row').first()).toBeVisible();
  expect(await top(page, '[data-testid=player-row]')).toBeLessThanOrEqual(400);
  await noSidewaysScroll(page, 'averages');
  await page.screenshot({ path: 'screenshots/phone-chartfirst-averages.png' });
  expect(errors).toEqual([]);
});

test('phone: the filters fold into one line that names the choice; "Change" opens them; a pick folds them again', async ({ page }) => {
  for (const url of [AVERAGES, '/player/ORL/1631094?s=2025-26']) {
    await page.goto(url);
    await settle(page);
    const line = page.getByTestId('filter-line');
    const words = page.getByTestId('filter-words');
    await expect(words).toContainText('All games · Any rest');
    await expect(page.getByTestId('filter-chips')).toHaveCount(0);
    await line.tap();
    await expect(page.getByTestId('filter-chips')).toBeVisible();
    await page.getByRole('group', { name: 'Game window' }).getByRole('button', { name: 'Last 10' }).tap();
    await expect(page).toHaveURL(/w=10/);
    await expect(page.getByTestId('filter-chips')).toHaveCount(0);
    await expect(words).toHaveText(/^Last 10 · All games · Any rest/);
    await line.tap();
    await page.getByRole('group', { name: 'Home or away' }).getByRole('button', { name: 'Home' }).tap();
    await expect(words).toContainText('Home games only');
    await noSidewaysScroll(page, url);
  }
});

test('phone: legends and hints are behind the "?"; a tap opens them, a tap outside closes them', async ({ page }) => {
  await page.goto(GAME);
  await settle(page);
  await expect(page.getByTestId('trouble-legend')).toHaveCount(0);
  await expect(page.getByText('Tap a row for both lineups')).toHaveCount(0);
  await page.getByTestId('legend-q').first().tap();
  const pop = page.getByTestId('chart-legend');
  await expect(pop).toBeVisible();
  await expect(pop).toContainText('Foul Trouble:');
  await expect(pop).toContainText('Tap a row for both lineups');
  await expect(pop).toContainText('What is a bar?');
  const box = (await pop.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(390);
  await page.mouse.click(5, 830);
  await expect(pop).toHaveCount(0);
  await page.goto(AVERAGES);
  await settle(page);
  await expect(page.getByTestId('typical-legend')).toHaveCount(0);
  await page.getByTestId('legend-q').first().tap();
  await expect(page.getByTestId('view-legend')).toContainText('Typical rotation:');
  await expect(page.getByTestId('view-legend').getByTestId('squares-legend')).toBeVisible();
  await page.mouse.click(5, 830);
  await expect(page.getByTestId('view-legend')).toHaveCount(0);
});

test('phone: every option of the old toolbar is in ⚙ Settings and keeps its value after a reload', async ({ page }) => {
  await page.goto(GAME);
  await settle(page);
  await expect(page.locator('.gc-controls')).toHaveCount(0);
  await page.getByTestId('readout-settings').tap();
  const panel = page.getByTestId('readout-settings-panel');
  await expect(panel).toBeVisible();
  const r = (await panel.boundingBox())!;
  expect(r.x).toBeGreaterThanOrEqual(0);
  expect(r.x + r.width).toBeLessThanOrEqual(390);
  // defaults
  await expect(panel.getByRole('checkbox', { name: 'Foul trouble colors' })).toBeChecked();
  await expect(panel.getByTestId('usual-toggle')).toBeChecked();
  await expect(panel.getByTestId('compact-toggle')).not.toBeChecked();
  await expect(panel.getByLabel('Both teams', { exact: true })).toBeChecked();
  await expect(panel.getByLabel('Stint details')).toBeChecked();
  await expect(panel.getByLabel('Foul counts')).toBeChecked();
  await expect(panel.getByTestId('bar-points-toggle')).not.toBeChecked();
  // change every one
  await panel.getByRole('checkbox', { name: 'Foul trouble colors' }).uncheck();
  await panel.getByTestId('usual-toggle').uncheck();
  await panel.getByTestId('compact-toggle').check();
  await panel.getByLabel('Hovered player’s team only').check();
  await panel.getByLabel('Stint details').uncheck();
  await panel.getByLabel('Foul counts').uncheck();
  await panel.getByTestId('bar-points-toggle').check();
  await expect(page.getByTestId('game-chart')).toHaveAttribute('data-compact', 'true');
  await page.reload();
  await settle(page);
  await openSettings(page);
  await expect(panel.getByRole('checkbox', { name: 'Foul trouble colors' })).not.toBeChecked();
  await expect(panel.getByTestId('usual-toggle')).not.toBeChecked();
  await expect(panel.getByTestId('compact-toggle')).toBeChecked();
  await expect(panel.getByLabel('Hovered player’s team only')).toBeChecked();
  await expect(panel.getByLabel('Stint details')).not.toBeChecked();
  await expect(panel.getByLabel('Foul counts')).not.toBeChecked();
  await expect(panel.getByTestId('bar-points-toggle')).toBeChecked();
  // a tap outside closes it
  await page.mouse.click(5, 830);
  await expect(panel).toHaveCount(0);
});
