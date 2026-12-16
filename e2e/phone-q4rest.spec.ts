// RK-34 on a phone: one column (games list under the table), no sideways scroll, a game link opens /q4/, the player
// page line = the page's count.

import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { readSeasonGames } from '../scripts/lib/generated.ts';
import { buildRRFile, rrRows } from '../src/domain/restReturn.ts';
import { noSidewaysScroll, settle } from './helpers.ts';

const SEASON = '2025-26';
const rows = rrRows(buildRRFile(readSeasonGames('data', SEASON)));

test('phone: rest and return in one column, no sideways scroll', async ({ page }, info) => {
  await page.goto(`/q4rest?s=${SEASON}`);
  await settle(page);
  await expect(page.getByTestId('rr-row')).toHaveCount(rows.length);
  const [t, l] = [await page.getByTestId('rr-table').boundingBox(), await page.getByTestId('rr-games').boundingBox()];
  expect(l!.y).toBeGreaterThan(t!.y);
  await noSidewaysScroll(page, 'q4rest');
  // The table fits the screen: no scrolling inside its own box either.
  const [sw, cw] = await page.locator('.rr-board .table-wrap').evaluate((e) => [e.scrollWidth, e.clientWidth]);
  expect(sw).toBeLessThanOrEqual(cw);
  mkdirSync('screenshots', { recursive: true });
  await page.screenshot({ path: `screenshots/${info.project.name}-rk34-q4rest.png`, fullPage: false });
  await page.getByTestId('rr-game-link').first().tap();
  await expect(page).toHaveURL(/\/q4\/\d+\?/);
});

test('phone: the player page line matches the page', async ({ page }) => {
  const r = rows[0]!;
  await page.goto(`/player/${r.team}/${r.id}?s=${SEASON}`);
  await settle(page);
  await expect(page.getByTestId('rr-counter')).toContainText(`${r.hits} of ${r.close} close games`);
  await noSidewaysScroll(page, 'player');
});
