// RK-21 on a phone (390 px): squares fit with no sideways scroll; a tap on a square shows what happened, a second
// tap opens the game.

import { test, expect, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { missedCase } from './missedHelpers.ts';

const TY = 1629660; // Ty Jerome (MEM)
const some = missedCase();
const noSideways = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);

test('Averages last 5 and season, and the player page: no sideways scroll; screenshots', async ({ page }) => {
  mkdirSync('screenshots', { recursive: true });
  for (const [name, url] of [
    ['averages-missed-last5', `/team/MEM?s=2026-27&w=5`],
    ['averages-missed-season', `/team/MEM?s=2026-27`],
    ['player-missed', `/player/MEM/${TY}?s=2026-27&w=10`],
  ] as const) {
    await page.goto(url);
    await expect(page.getByTestId('game-square').first()).toBeVisible();
    await noSideways(page);
    await page.screenshot({ path: `screenshots/phone-${name}.png`, fullPage: true });
  }
  await page.goto(`/team/${some.team}?s=2026-27&w=5`);
  for (const tab of ['Heat map', 'Game by game']) {
    await page.getByTestId('team-block').first().getByRole('button', { name: tab }).click();
    await expect(page.locator(`[data-testid="player-row"][data-player="${some.player}"]`).getByTestId('game-square')).toHaveCount(5);
    await noSideways(page);
  }
});

test('tap a square: pop-up with the date; tap it again: the game opens', async ({ page }) => {
  await page.goto(`/team/${some.team}?s=2026-27&w=5`);
  const sq = page.locator(`[data-testid="player-row"][data-player="${some.player}"]`).getByTestId('game-square').first();
  const title = (await sq.getAttribute('title'))!;
  const game = (await sq.getAttribute('data-game'))!;
  await sq.tap();
  await expect(page.getByTestId('square-tip')).toContainText(title);
  await expect(page.getByTestId('square-tip')).toContainText('Tap again to open the game.');
  await expect(page).toHaveURL(new RegExp(`/team/${some.team}`));
  await sq.tap();
  await expect(page).toHaveURL(new RegExp(`/game/${game}\\?`));
});
