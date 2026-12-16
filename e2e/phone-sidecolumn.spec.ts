// RK-42 on a phone: the team page has no right column; no sideways page scroll.

import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { CURRENT, noSidewaysScroll, settle } from './helpers.ts';

test('team page: no right column, no sideways scroll; screenshot', async ({ page }) => {
  mkdirSync('screenshots', { recursive: true });
  await page.goto(`/team/ORL?s=${CURRENT}`);
  await settle(page);
  await page.getByTestId('team-block').first().getByTestId('game-square').first().waitFor();
  await expect(page.getByTestId('side-column')).toHaveCount(0);
  await noSidewaysScroll(page, 'team page');
  await page.screenshot({ path: 'screenshots/phone-rk42-team.png' });
});
