// RK-43: the player page's game table in the right column (1,920 px): one row per game of the selection (the same
// games as his squares), newest first, PTS from the box score, averages last; follows the filters. 1,280 px and phone:
// absent (e2e/nextgame.spec.ts, e2e/phone-nextgame.spec.ts).

import { test, expect } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import { CURRENT, settle, trackErrors } from './helpers.ts';
import type { Game } from '../src/domain/types.ts';

const TEAM = 'ORL';
const TDS = 1641783; // Tristan da Silva: played most games, missed a few (one with an injury in the box score)
const game = (id: string) => JSON.parse(readFileSync(`data/${CURRENT}/games/${id}.json`, 'utf8')) as Game;

test('1,920 px: his games beside the page, the same as his squares, PTS = box score', async ({ page }) => {
  const errors = trackErrors(page);
  mkdirSync('screenshots', { recursive: true });
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto(`/player/${TEAM}/${TDS}?s=${CURRENT}`);
  await settle(page);
  const table = page.getByTestId('side-column').getByTestId('player-table');
  await expect(table).toBeVisible();
  const squares = await page.getByTestId('player-squares').getByTestId('game-square').evaluateAll((els) => els.map((e) => e.getAttribute('data-game')));
  const rows = table.getByTestId('player-table-row');
  const ids = await rows.evaluateAll((els) => els.map((e) => e.getAttribute('data-game')));
  expect(ids).toEqual(squares);
  expect(ids.length).toBeGreaterThan(10);
  // newest first; PTS equal the box score's
  const dates = ids.map((id) => game(id!).date);
  expect(dates).toEqual([...dates].sort().reverse());
  for (const id of ids) {
    const p = game(id!).players.find((x) => x.id === TDS && x.team === TEAM);
    const row = table.locator(`[data-testid="player-table-row"][data-game="${id}"]`);
    if (p?.played && p.stints.length) await expect(row.getByTestId('player-table-pts')).toHaveText(String(p.pts));
    else await expect(row).toHaveAttribute('data-kind', 'missed');
  }
  await expect(table.locator('[data-kind="missed"]').first()).toBeVisible();
  await expect(table.getByTestId('player-table-avg')).toContainText(await page.getByTestId('player-averages').getAttribute('data-games').then((n) => `Average · ${n} games played`));
  await expect(table.locator('th', { hasText: 'PTS' })).toHaveAttribute('title', 'PTS: points he scored in this game');
  // the table scrolls in its own box: the page is no taller for it, the column stays inside the window
  const col = (await page.getByTestId('side-column').boundingBox())!;
  expect(col.y + col.height).toBeLessThanOrEqual(1080);
  await page.screenshot({ path: 'screenshots/rk43-player-table.png' });

  // follows the filters: Last 5 → 5 rows
  await page.getByRole('button', { name: 'Last 5', exact: true }).click();
  await expect(rows).toHaveCount(5);
  // a date opens the game
  const first = await rows.first().getAttribute('data-game');
  await rows.first().locator('a').first().click();
  await expect(page).toHaveURL(new RegExp(`/game/${first}`));
  expect(errors).toEqual([]);
});
