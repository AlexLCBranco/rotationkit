// RK-17 (desktop): the Team column of By day's leaders, Leaders and Full Q4 shows the team's logo (labelled with its
// name) instead of a colour block; the three letters stay a team link; rows keep today's height.

import { test, expect } from '@playwright/test';
import { checkTeamCells, ROW_HEIGHT_BEFORE_RK17, TEAM_TABLES, trackErrors } from './helpers.ts';

for (const [what, url, rowId] of TEAM_TABLES) {
  test(`${what}: team logo in every Team cell, no colour block, same row height`, async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto(url);
    await checkTeamCells(page, rowId, ROW_HEIGHT_BEFORE_RK17.desktop);
    expect(errors).toEqual([]);
  });
}

test('a logo that cannot load falls back to the colour block, still labelled', async ({ page }) => {
  await page.route('https://cdn.nba.com/logos/**', (r) => r.abort());
  await page.goto(TEAM_TABLES[1]![1]);
  await expect(page.getByTestId('leaders-row').first()).toBeVisible();
  await expect(page.locator('.team-cell-fallback').first()).toBeVisible();
  await expect(page.locator('img.team-cell-logo')).toHaveCount(0);
  await checkTeamCells(page, 'leaders-row', ROW_HEIGHT_BEFORE_RK17.desktop);
});
