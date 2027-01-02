// RK-54 on the phone (private build): the same cuts; both lines wrap, the four boxes two by two, a tap opens the pop-up.

import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { CURRENT, noSidewaysScroll, settle } from './helpers.ts';
import { blocksUnderNames } from './quarters.ts';

test('phone: lines, boxes, squares and the pop-up; no sideways scroll', async ({ page }) => {
  mkdirSync('screenshots', { recursive: true });
  await page.goto(`/player/MIA/1630558?s=${CURRENT}`);
  await settle(page);
  await expect(page.getByTestId('player-avg-top')).toContainText('1st half');
  await expect(page.getByTestId('fourth-line')).toContainText('4th quarter: played all 12 minutes in');
  await expect(page.getByTestId('player-band')).toHaveCount(0);
  const tops = await page.getByTestId('sit-box').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
  expect(tops).toHaveLength(4);
  expect(new Set(tops).size).toBe(2); // two by two (RK-55)
  await expect(page.getByTestId('pv-statline').first()).toContainText(/^1st half \d+:\d\d · 2nd half \d+:\d\d · /);
  await blocksUnderNames(page, '[data-testid=player-grid] .axis-labels span', '[data-testid=game-row] .track'); // RK-72
  await noSidewaysScroll(page, 'player page');
  await page.screenshot({ path: 'screenshots/phone-rk54.png' });

  await expect(page.getByTestId('readout')).toHaveCount(0);
  await page.getByTestId('pl-stint').first().tap();
  const pop = page.getByTestId('readout');
  await expect(pop).toHaveText(/^(In )?Q\d/);
  const b = (await pop.boundingBox())!;
  expect(b.x).toBeGreaterThanOrEqual(0);
  expect(b.x + b.width).toBeLessThanOrEqual(390);
  await expect(page).toHaveURL(/\/player\//);
  await page.screenshot({ path: 'screenshots/phone-rk54-pop.png' });
  await page.getByTestId('player-avg-top').tap();
  await expect(pop).toHaveCount(0);
});
