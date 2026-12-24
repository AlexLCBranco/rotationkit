// RK-47 on the phone (private build): the line in the games list, on a player's page and on Home; no sideways scroll.

import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { CURRENT, noSidewaysScroll, settle } from './helpers.ts';
import { CLE, LINE, NOTE, lastGame, oneGameBehind, player } from './notLoadedData.ts';

test('phone: games list, player page, team page and Home say it', async ({ page }) => {
  mkdirSync('screenshots', { recursive: true });
  await oneGameBehind(page);

  await page.goto(`/game/${lastGame.id}?t=ORL&s=${CURRENT}`);
  await settle(page);
  await page.getByTestId('list-expand').tap();
  await expect(page.getByTestId('missing-row')).toContainText(LINE);
  await noSidewaysScroll(page, 'games list');
  await page.getByTestId('missing-row').scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'screenshots/phone-rk47-games.png' });

  await page.goto(`/player/ORL/${player.id}?s=${CURRENT}`);
  await settle(page);
  const row = page.getByTestId('missing-row');
  await expect(row).toContainText(LINE);
  await expect(page.getByTestId('player-averages')).toContainText(NOTE);
  const [a, b] = [(await row.locator('.no-data-text').boundingBox())!, (await page.getByTestId('game-row').first().locator('.strip').boundingBox())!];
  expect(Math.abs(a.x - b.x)).toBeLessThanOrEqual(1);
  await noSidewaysScroll(page, 'player page');
  await row.scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'screenshots/phone-rk47-player.png' });

  await page.goto(`/team/ORL?s=${CURRENT}`);
  await settle(page);
  await expect(page.getByTestId('selection-label')).toContainText(NOTE);
  await noSidewaysScroll(page, 'team page');

  await page.goto(`/?s=${CURRENT}`);
  await settle(page);
  const card = page.locator(`[data-testid=dv-game][data-game="${CLE}"]`);
  await expect(card.getByTestId('dv-missing')).toHaveText(LINE);
  await noSidewaysScroll(page, 'Home');
  await card.scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'screenshots/phone-rk47-home.png' });
});
