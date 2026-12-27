// RK-55 on the phone (private build): the boxes two by two; a tap on a line lists its games, the chip lists all again.

import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { CURRENT, noSidewaysScroll, settle } from './helpers.ts';

test('phone: tap a line, the chip takes it off; a tap on "Q4" reads the whole box; no sideways scroll', async ({ page }) => {
  mkdirSync('screenshots', { recursive: true });
  await page.goto(`/player/MIA/1630558?s=${CURRENT}`);
  await settle(page);
  const rows = page.getByTestId('game-row');
  await expect(rows.first()).toBeVisible();
  const all = await rows.count();
  const box = page.locator('[data-testid=sit-box][data-q="4"]');
  await box.scrollIntoViewIfNeeded(); // (scrolling closes a hover text)
  await box.locator('.sit-q').tap();
  await expect(page.getByTestId('tap-tip')).toContainText(/^4th quarter, \d+ games he played:/);
  const line = box.getByTestId('pattern-line').first();
  const n = Number(/(\d+) games?$/.exec(await line.innerText())![1]);
  await line.tap();
  await expect(rows).toHaveCount(n);
  await expect(page.getByTestId('pattern-chip')).toBeVisible();
  await noSidewaysScroll(page, 'player page');
  await page.screenshot({ path: 'screenshots/phone-rk55.png' });
  await page.getByTestId('pattern-chip').tap();
  await expect(rows).toHaveCount(all);

  await page.goto(`/team/MIA?s=${CURRENT}`);
  await expect(page.getByTestId('averages-table')).toBeVisible();
  await noSidewaysScroll(page, 'averages');
});
