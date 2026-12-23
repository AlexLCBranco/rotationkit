// RK-46 on the phone (private build): the busy marks sit under the date; a tap reads one and stays on the page.

import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { noSidewaysScroll, settle } from './helpers.ts';
import { BRUNSON, CHI_B2B } from './rowMarks.ts';

test('phone: chips under the date, tap opens the pop-up, no sideways scroll', async ({ page }) => {
  mkdirSync('screenshots', { recursive: true });
  await page.goto(BRUNSON);
  await settle(page);
  const row = page.getByTestId('game-row').filter({ has: page.locator(`a[href*="${CHI_B2B}"]`) });
  const chip = row.getByTestId('tag-b2b2');
  await expect(chip).toHaveText('B2B 2');
  const [date, box] = [(await row.locator('.pv-when').boundingBox())!, (await chip.boundingBox())!];
  expect(box.y).toBeGreaterThanOrEqual(date.y + date.height - 1);
  const strips = await page.getByTestId('player-grid').locator('.row .strip').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().left)));
  expect(new Set(strips).size).toBe(1);
  await noSidewaysScroll(page, 'player page');

  const url = page.url();
  await row.getByTestId('tag-3in4').tap();
  await expect(page.getByTestId('tif-pop')).toContainText('4 games in 6 days');
  expect(page.url()).toBe(url);
  await noSidewaysScroll(page, 'player page with the pop-up');
  await page.screenshot({ path: 'screenshots/phone-rk46-row-marks.png' });
});
