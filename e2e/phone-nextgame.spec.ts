// RK-44 on a phone: no "Next game" box on the team or the player page; no sideways page scroll.

import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { CURRENT, noSidewaysScroll, settle } from './helpers.ts';

test('team and player page: no next-game box, no sideways scroll; screenshot', async ({ page }) => {
  mkdirSync('screenshots', { recursive: true });
  await page.goto(`/team/ORL?s=${CURRENT}`);
  await settle(page);
  await page.getByTestId('team-block').first().getByTestId('game-square').first().waitFor();
  await expect(page.getByTestId('next-game')).toHaveCount(0);
  await noSidewaysScroll(page, 'team page');
  const href = await page.getByTestId('team-block').first().locator('a[href*="/player/ORL/"]').first().getAttribute('href');
  await page.goto(href!);
  await settle(page);
  await page.getByTestId('player-grid').waitFor();
  await expect(page.getByTestId('next-game')).toHaveCount(0);
  await expect(page.getByTestId('side-column')).toHaveCount(0);
    await expect(page.getByTestId('player-table')).toHaveCount(0);
  await noSidewaysScroll(page, 'player page');
  await page.screenshot({ path: 'screenshots/phone-rk44-player.png' });
});
