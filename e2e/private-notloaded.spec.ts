// RK-47 (private build): a game that was played but has no data yet says so, everywhere it is missing from.

import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { CURRENT, expectNoCutText, noSidewaysScroll, settle, trackErrors } from './helpers.ts';
import { CLE, LINE, NOTE, lastGame, oneGameBehind, player } from './notLoadedData.ts';

// (a team file still on its way when a test ends is no failure)
test.afterEach(({ page }) => page.unrouteAll({ behavior: 'ignoreErrors' }));
test.beforeEach(async ({ page }) => {
  mkdirSync('screenshots', { recursive: true });
  await oneGameBehind(page);
});

test('games list: the row sits above the latest game, says so, is not dimmed and opens nothing', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto(`/game/${lastGame.id}?t=ORL&s=${CURRENT}`);
  await settle(page);
  const row = page.getByTestId('missing-row');
  await expect(row).toHaveCount(1);
  await expect(row).toHaveAttribute('data-id', CLE);
  await expect(row).toContainText('Dec 16');
  await expect(row).toContainText('CLE');
  await expect(row).toContainText(LINE);
  await expect(row).toHaveCSS('opacity', '1');
  await expect(row.locator('a[href*="/game/"]')).toHaveCount(0);
  await expect(page.locator(`[data-testid=upcoming-row][data-id="${CLE}"]`)).toHaveCount(0);
  await expect(page.getByTestId('upcoming-row')).toHaveCount(3);
  const order = await page.getByTestId('game-list-rows').locator('tbody tr').evaluateAll((els) => els.slice(3, 5).map((e) => e.getAttribute('data-id')));
  expect(order).toEqual([CLE, lastGame.id]);
  // the whole line is inside its row and the list
  const [r, t, list] = [(await row.boundingBox())!, (await row.locator('.not-loaded').boundingBox())!, (await page.getByTestId('game-list').boundingBox())!];
  expect(t.y + t.height).toBeLessThanOrEqual(r.y + r.height + 1);
  expect(t.x + t.width).toBeLessThanOrEqual(list.x + list.width);
  const url = page.url();
  await row.getByText(LINE).click();
  expect(page.url()).toBe(url);
  await expectNoCutText(page, 'games list');
  await page.screenshot({ path: 'screenshots/rk47-games.png' });
  expect(errors).toEqual([]);
});

test('team page: the note, "Next game" and the last game name it', async ({ page }) => {
  const errors = trackErrors(page);
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto(`/team/ORL?s=${CURRENT}`);
  await settle(page);
  await expect(page.getByTestId('selection-label')).toContainText(NOTE);
  const box = page.getByTestId('next-game');
  await expect(box).toHaveAttribute('data-game', '0022600388');
  await expect(box.getByTestId('missed-last')).toHaveCount(1);
  await expect(box.getByTestId('missed-last')).toHaveAttribute('data-game', CLE);
  await expect(box.getByTestId('missed-last')).toContainText('Missed the last game (Dec 16 vs CLE):');
  await expect(box.getByTestId('missed-last-missing')).toHaveText(LINE);
  await expect(box.getByTestId('missed-last-list')).toHaveCount(0);
  await expect(page.getByTestId('last-game-missing')).toHaveText(`Dec 16 vs CLE · ${LINE}`);
  await page.screenshot({ path: 'screenshots/rk47-team.png' });
  // a selection that would not hold the game (it was at home) is not missing it
  await page.goto(`/team/ORL?s=${CURRENT}&v=away`);
  await settle(page);
  await expect(page.getByTestId('selection-label')).toContainText('away');
  await expect(page.getByTestId('not-in-numbers')).toHaveCount(0);
  expect(errors).toEqual([]);
});

for (const width of [1280, 1900])
  test(`player page, ${width} px: his row, both average lines and "Next game"`, async ({ page }) => {
    const errors = trackErrors(page);
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/player/ORL/${player.id}?s=${CURRENT}`);
    await settle(page);
    const row = page.getByTestId('missing-row');
    await expect(row).toContainText('Dec 16 vs CLE');
    await expect(row).toContainText(LINE);
    await expect(page.getByTestId('player-grid').locator('.row').first()).toHaveAttribute('data-id', CLE);
    for (const id of ['selection-label', 'player-avg-top', 'player-averages']) await expect(page.getByTestId(id)).toContainText(NOTE);
    // the line starts where the bars start
    const [a, b] = [(await row.locator('.no-data-text').boundingBox())!, (await page.getByTestId('game-row').first().locator('.strip').boundingBox())!];
    expect(Math.abs(a.x - b.x)).toBeLessThanOrEqual(1);
    if (width === 1900) await expect(page.getByTestId('next-game').getByTestId('missed-last-missing')).toHaveText(LINE);
    await noSidewaysScroll(page, 'player page');
    await page.screenshot({ path: `screenshots/rk47-player-${width}.png` });
    expect(errors).toEqual([]);
  });

test('Home: the game is on "Latest games", with the line in place of the score', async ({ page }) => {
  await page.goto(`/?s=${CURRENT}`);
  await settle(page);
  await expect(page.getByTestId('home-games-title')).toHaveText('Latest games');
  const card = page.locator(`[data-testid=dv-game][data-game="${CLE}"]`);
  await expect(card.getByTestId('dv-missing')).toHaveText(LINE);
  await expect(card.getByTestId('dv-score')).toHaveCount(0);
  await expect(card).toHaveCSS('opacity', '1');
  await expect(page.getByTestId('dv-leaders-empty')).toHaveText(`${LINE}.`);
  await page.screenshot({ path: 'screenshots/rk47-home.png' });
});

test('three hours after the start it is still an upcoming game', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-17T03:00:00Z'));
  await page.goto(`/game/${lastGame.id}?t=ORL&s=${CURRENT}`);
  await settle(page);
  await expect(page.locator(`[data-testid=upcoming-row][data-id="${CLE}"]`)).toHaveCount(1);
  await expect(page.getByTestId('missing-row')).toHaveCount(0);
});

test('a link to the game itself says so', async ({ page }) => {
  await page.goto(`/?game=${CLE}`);
  await expect(page.getByTestId('deeplink-matchup')).toContainText(`${LINE}.`);
});
