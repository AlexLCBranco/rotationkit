// RK-34 (desktop): "4th quarter: rest and return" lists rows = the rule on the data; the games list sits beside the
// table; a game link opens that game's 4th quarter; the player page line has the same count.

import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { readSeasonGames } from '../scripts/lib/generated.ts';
import { buildRRFile, rrRows } from '../src/domain/restReturn.ts';
import { noSidewaysScroll, settle, trackErrors } from './helpers.ts';

const SEASON = '2025-26';
const rows = rrRows(buildRRFile(readSeasonGames('data', SEASON)));

test('the page lists the rows the rule gives, next to Full 4th quarters in the menu', async ({ page }, info) => {
  const errors = trackErrors(page);
  await page.goto(`/fullq4?s=${SEASON}`);
  await page.getByTestId('how-q4rest').click();
  await expect(page).toHaveURL(new RegExp(`/q4rest\\?s=${SEASON}$`));
  await settle(page);
  await expect(page.getByTestId('rr-rule')).toContainText('12:00');
  const shown = await page.getByTestId('rr-row').evaluateAll((els) => els.map((e) => [e.getAttribute('data-team'), Number(e.getAttribute('data-player')), Number(e.getAttribute('data-hits')), Number(e.getAttribute('data-close'))]));
  expect(shown).toEqual(rows.map((r) => [r.team, r.id, r.hits, r.close]));
  // Desktop: the games list beside the table, the first row's games.
  const [t, l] = [await page.getByTestId('rr-table').boundingBox(), await page.getByTestId('rr-games').boundingBox()];
  expect(l!.x).toBeGreaterThan(t!.x + t!.width - 1);
  await expect(page.getByTestId('rr-game')).toHaveCount(rows[0]!.hits);
  await noSidewaysScroll(page, 'q4rest');
  mkdirSync('screenshots', { recursive: true });
  await page.screenshot({ path: `screenshots/${info.project.name}-rk34-q4rest.png` });
  expect(errors).toEqual([]);
});

test('team filter, everyone switch, sort; picking a row shows its games; a game link opens /q4/', async ({ page }) => {
  await page.goto(`/q4rest?s=${SEASON}&lt=CLE`);
  await settle(page);
  const cle = rows.filter((r) => r.team === 'CLE');
  await expect(page.getByTestId('rr-row')).toHaveCount(cle.length);
  await page.getByTestId('rr-all').click();
  await expect(page).toHaveURL(/all=1/);
  await expect(page.getByTestId('rr-row')).toHaveCount(rrRows(buildRRFile(readSeasonGames('data', SEASON)), { team: 'CLE', all: true }).length);
  await page.getByTestId('rr-sort-name').click();
  await expect(page).toHaveURL(/sort=name/);
  const names = await page.locator('[data-testid="rr-row"] .ld-name').allTextContents();
  expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
  const second = page.getByTestId('rr-row').nth(1);
  const id = await second.getAttribute('data-player');
  await second.getByTestId('rr-count').click();
  await expect(page.getByTestId('rr-games')).toHaveAttribute('data-player', id!);
  const game = await page.getByTestId('rr-game').first().getAttribute('data-game');
  await page.getByTestId('rr-game-link').first().click();
  await expect(page).toHaveURL(new RegExp(`/q4/${game}\\?`));
});

test("the player page line matches the page's count and links to his row", async ({ page }) => {
  const r = rows[0]!;
  await page.goto(`/player/${r.team}/${r.id}?s=${SEASON}`);
  await settle(page);
  const line = page.getByTestId('rr-counter');
  await expect(line).toContainText(`Rest and return in the 4th: ${r.hits} of ${r.close} close games`);
  await page.getByTestId('rr-counter-link').click();
  await expect(page).toHaveURL(new RegExp(`/q4rest\\?s=${SEASON}&.*lt=${r.team}&pl=${r.team}-${r.id}$`));
  const row = page.locator(`[data-testid="rr-row"][data-player="${r.id}"]`);
  await expect(row).toHaveAttribute('data-hits', String(r.hits));
  await expect(row).toHaveAttribute('aria-selected', 'true');
});
