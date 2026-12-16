// RK-39: the player page's game rows show PTS / REB / AST from the box score, and the line under the list gives
// his averages over exactly the games picked. The owner's case: Stephon Castle without Fox and Harper.

import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { index } from './helpers.ts';
import type { Game } from '../src/domain/types.ts';

const S = '2026-27';
const CASTLE = 1642264;
const FOX = 1628368;
const HARPER = 1642844;

test('Castle without Fox and Harper: each row\'s PTS equals the box score; the averages line gives their mean', async ({ page }) => {
  await page.goto(`/player/SAS/${CASTLE}?s=${S}&p=${FOX},${HARPER}&m=without`);
  const rows = page.getByTestId('game-row');
  await expect(rows.first()).toBeVisible();
  const n = await rows.count();
  expect(n).toBeGreaterThanOrEqual(3);
  const pts: number[] = [];
  for (let i = 0; i < n; i++) {
    const row = rows.nth(i);
    const id = (await row.locator('a[href*="/game/"]').first().getAttribute('href'))!.match(/game\/(\d+)/)![1]!;
    expect(index(S).some((e) => e.id === id)).toBe(true);
    const g = JSON.parse(readFileSync(`data/${S}/games/${id}.json`, 'utf8')) as Game;
    const p = g.players.find((x) => x.id === CASTLE)!;
    await expect(row.getByTestId('pv-pts')).toHaveText(String(p.pts));
    await expect(row.getByTestId('pv-reb')).toHaveText(String(p.reb));
    await expect(row.getByTestId('pv-ast')).toHaveText(String(p.ast));
    pts.push(p.pts);
  }
  const avg = page.getByTestId('player-averages');
  await expect(avg).toHaveAttribute('data-games', String(n));
  await expect(avg).toContainText(`Averages over ${n} games played:`);
  await expect(avg.getByTestId('avg-pts')).toHaveText(`${(pts.reduce((a, b) => a + b, 0) / n).toFixed(1)} pts`);
  // The column heads say what they mean.
  await expect(page.locator('.gh.pv-stat[title^="PTS: points he scored in this game"]')).toHaveCount(1);
});
