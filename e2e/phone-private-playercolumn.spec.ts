// RK-52 on the phone (private build): the player on top as before, the two short lines under his team, no sideways scroll.

import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { CURRENT, noSidewaysScroll, settle } from './helpers.ts';
import { oneGameBehind } from './notLoadedData.ts';

test('phone: "Next:" and "Missed" under the team, then the roster toggle and the filters', async ({ page }) => {
  mkdirSync('screenshots', { recursive: true });
  // (a frozen day: ORL at noon on Dec 15, 2026, with Dec 14 vs PHI as its last game)
  await oneGameBehind(page);
  await page.clock.setFixedTime(new Date('2026-12-15T17:00:00Z'));
  await page.goto(`/player/ORL/1631094?s=${CURRENT}`);
  await settle(page);
  await expect(page.getByTestId('next-line')).toContainText('vs CLE (home)');
  await expect(page.getByTestId('missed-line')).toContainText('Missed Dec 14:');
  const y = async (id: string) => (await page.getByTestId(id).first().boundingBox())!.y;
  const order = [await y('player-team-name'), await y('next-line'), await y('missed-line'), await y('season-chips'), await y('roster-toggle'), await y('filter-line')];
  expect(order).toEqual([...order].sort((a, b) => a - b));
  await page.getByTestId('missed-note').tap();
  await expect(page.locator('.tap-tip')).toContainText('Wagner: OUT – injury/illness: Left Ankle Sprain');
  await noSidewaysScroll(page, 'player page');
  await page.screenshot({ path: 'screenshots/phone-rk52-column.png' });
});
test.afterEach(({ page }) => page.unrouteAll({ behavior: 'ignoreErrors' }));
