// RK-5, RK-72: a stint that runs across a quarter break: a piece in each quarter's block, one label; the readout gives the total plus the split. Fixture: Aaron Nesmith (IND), Oct 31 2025 vs
// ATL (0022500020): on court from Q2 3:17 through Q3 4:10 (stored as 1243–1440 and 1440–1910 → 3:17 + 7:50 = 11:07).

import { test, expect, type Locator } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { xIn } from './quarters.ts';
import type { Game } from '../src/domain/types.ts';

const GAME = '0022500020';
const NESMITH = 1630174;
const g = JSON.parse(readFileSync(`data/2025-26/games/${GAME}.json`, 'utf8')) as Game;

test('the fixture still has the Q2→Q3 stint', () => {
  const p = g.players.find((x) => x.id === NESMITH)!;
  expect(p.stints.map((s) => [s[0], s[1]])).toContainEqual([1243, 1440]);
  expect(p.stints.map((s) => [s[0], s[1]])).toContainEqual([1440, 1910]);
});

test('player page: the Q2→Q3 stint is a piece in each block, with one label over the gap (RK-72)', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`/player/IND/${NESMITH}?s=2025-26`);
  const row = page.getByTestId('game-row').filter({ has: page.locator(`a[href*="${GAME}"]`) });
  await expect(row).toHaveCount(1);
  const bar = row.locator('[data-testid=pl-stint][data-parts="2"]');
  await expect(bar).toHaveCount(1);
  await expect(bar.getByTestId('pl-stint-label')).toHaveText('11:07');
  const box = async (l: Locator) => (await l.boundingBox())!;
  const [q2, q3] = [await box(row.locator('[data-testid=quarter-block][data-period="2"]')), await box(row.locator('[data-testid=quarter-block][data-period="3"]'))];
  const [a, b] = [await box(bar.getByTestId('pl-stint-part').nth(0)), await box(bar.getByTestId('pl-stint-part').nth(1))];
  // the 2nd quarter's piece ends with its block, the 3rd quarter's starts with its own
  expect(Math.abs(a.x + a.width - (q2.x + q2.width))).toBeLessThan(1);
  expect(Math.abs(b.x - q3.x)).toBeLessThan(1);
  expect(a.width / q2.width).toBeCloseTo(197 / 720, 1);
  expect(b.width / q3.width).toBeCloseTo(470 / 720, 1);
  const l = await box(bar.getByTestId('pl-stint-label'));
  expect(l.x).toBeLessThan(q2.x + q2.width);
  expect(l.x + l.width).toBeGreaterThan(q3.x);
  await bar.hover();
  await expect(page.getByTestId('readout')).toContainText('· 11:07 — Q2 3:17, Q3 7:50 ·');
  expect(errors).toEqual([]);
});

test('game chart: hovering a stint that continues across the break gives the whole run and its split', async ({ page }) => {
  await page.goto(`/game/${GAME}?t=IND&s=2025-26`);
  await page.getByTestId('list-collapse').click(); // the whole timeline in view at 1280 px
  const row = page.locator(`[data-testid=gc-player-row][data-player="${NESMITH}"]`);
  await expect(page.getByTestId('usual-stint').first()).toBeVisible(); // layout settled
  await row.scrollIntoViewIfNeeded();
  const track = row.locator('.gc-track');
  const b = (await track.boundingBox())!;
  await page.mouse.move(b.x + xIn(b.width, 1700, g.periods) - 3, b.y + b.height - 6);
  await page.mouse.move(b.x + xIn(b.width, 1700, g.periods), b.y + b.height - 6);
  await expect(page.getByTestId('chart-tip')).toHaveAttribute('data-player', String(NESMITH));
  await expect(page.getByTestId('readout-stint')).toContainText('in a row: 11:07 — Q2 3:17, Q3 7:50');
  // A stint inside one quarter: no "in a row".
  await page.mouse.move(b.x + xIn(b.width, 200, g.periods), b.y + b.height - 6);
  await expect(page.getByTestId('readout-stint')).not.toContainText('in a row');
});
