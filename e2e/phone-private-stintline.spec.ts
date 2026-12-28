// RK-57 on the phone (private build): a tap on a bar opens the same three lines, inside the screen; Settings fits too.

import { test, expect } from '@playwright/test';
import { CURRENT, noSidewaysScroll, settle } from './helpers.ts';

test('phone: a bar\'s three lines and the switches fit the screen', async ({ page }) => {
  await page.goto(`/player/MIA/1630558?s=${CURRENT}`);
  await settle(page);
  await expect(page.getByTestId('avg-shots')).toHaveText(/^FG \d+% · 3P \d+% · \d+\.\d TO$/);
  await page.getByTestId('pl-stint').first().tap();
  const pop = page.getByTestId('readout');
  await expect(pop).toContainText(/ on the floor|→ out/);
  await expect(pop).toContainText(/\d-\d+ FG/);
  await expect(pop).toContainText(/\d TO · /);
  const b = (await pop.boundingBox())!;
  expect(b.x).toBeGreaterThanOrEqual(0);
  expect(b.x + b.width).toBeLessThanOrEqual(390);
  await page.screenshot({ path: 'screenshots/phone-rk57.png' });
  await page.getByTestId('player-avg-top').tap();
  await page.getByTestId('readout-settings').tap();
  const panel = page.getByTestId('readout-settings-panel');
  await expect(panel.getByTestId('readout-number-tov')).toBeChecked();
  const p = (await panel.boundingBox())!;
  expect(p.x).toBeGreaterThanOrEqual(0);
  expect(p.x + p.width).toBeLessThanOrEqual(390);
  await noSidewaysScroll(page, 'player page');
  await page.screenshot({ path: 'screenshots/phone-rk57-settings.png' });
});
