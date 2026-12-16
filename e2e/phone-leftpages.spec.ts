// RK-37 on a phone: the team page is unchanged (squares pinned on the right of the chart box), no sideways page scroll.

import { test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { noSidewaysScroll, settle } from './helpers.ts';

test('team page, three views: no sideways scroll; screenshot', async ({ page }) => {
  mkdirSync('screenshots', { recursive: true });
  await page.goto('/team/ATL?s=2026-27&w=0');
  await settle(page);
  const block = page.getByTestId('team-block').first();
  for (const tab of ['Typical stints', 'Heat map', 'Game by game']) {
    await block.getByRole('button', { name: tab }).click();
    await block.getByTestId('game-square').first().waitFor();
    await noSidewaysScroll(page, tab);
    await page.screenshot({ path: `screenshots/phone-rk37-${tab.replace(/ /g, '-').toLowerCase()}.png` });
  }
});
