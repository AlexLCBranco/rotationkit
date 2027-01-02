// RK-63 on the phone (private build): the row of buttons under his team, big enough for a finger, no sideways scroll.

import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { CURRENT, noSidewaysScroll, settle } from './helpers.ts';
import { nothingMissing } from './notLoadedData.ts';

test('phone: StatMuse, Box, CAL, Board, WOWY and Stat line shift under his team', async ({ page }) => {
  mkdirSync('screenshots', { recursive: true });
  await nothingMissing(page);
  await page.goto(`/player/MIA/1630558?s=${CURRENT}`);
  await settle(page);
  const links = page.getByTestId('player-tools').locator('a');
  await expect(links).toHaveText(['StatMuse', 'Box', 'CAL', 'Board', 'WOWY', 'Stat line shift']);
  for (const a of await links.all()) expect((await a.boundingBox())!.height).toBeGreaterThanOrEqual(32);
  await noSidewaysScroll(page, 'player page');
  await page.screenshot({ path: 'screenshots/phone-rk63-tools.png' });
});
