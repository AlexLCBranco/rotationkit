// RK-17 (phone, 390 px): same Team-column logos as on desktop, rows no taller than before, no sideways scroll.

import { test } from '@playwright/test';
import { checkTeamCells, noSidewaysScroll, ROW_HEIGHT_BEFORE_RK17, TEAM_TABLES } from './helpers.ts';

for (const [what, url, rowId] of TEAM_TABLES) {
  test(`phone ${what}: team logo in every Team cell, same row height, no sideways scroll`, async ({ page }) => {
    await page.goto(url);
    await checkTeamCells(page, rowId, ROW_HEIGHT_BEFORE_RK17.phone);
    await noSidewaysScroll(page, what);
  });
}
