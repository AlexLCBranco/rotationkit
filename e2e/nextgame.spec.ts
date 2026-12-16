// RK-44: "Next game" and who missed the last game, at the top of the right column of the team page and the player
// page (1,920 px). Never at 1,280 px. Phone: e2e/phone-nextgame.spec.ts.

import { test, expect, type Page } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import { CURRENT, index, schedule, settle, trackErrors } from './helpers.ts';
import { missedLastGame, nextGame } from '../src/domain/nextGame.ts';
import { easternToday } from '../src/domain/today.ts';
import { teamName } from '../src/app/teams.ts';
import type { Game } from '../src/domain/types.ts';

const TEAM = 'ORL';
const ix = index(CURRENT);
const next = nextGame(schedule(CURRENT), TEAM, new Set(ix.map((e) => e.id)), easternToday());
const games = ix
  .filter((e) => !e.id.startsWith('001') && (e.home === TEAM || e.away === TEAM))
  .map((e) => JSON.parse(readFileSync(`data/${CURRENT}/games/${e.id}.json`, 'utf8')) as Game);
const missed = missedLastGame(games, TEAM, CURRENT)!;
const player = missed.game.players.find((p) => p.team === TEAM && p.played && p.stints.length)!;

async function checkBox(page: Page) {
  const box = page.getByTestId('side-column').getByTestId('next-game');
  await expect(box).toBeVisible();
  if (next) {
    await expect(box).toHaveAttribute('data-game', next.id);
    await expect(box.getByTestId('next-game-opp')).toContainText(`${next.home ? 'Home, vs' : 'Away, @'} ${teamName(next.opp)}`);
    await expect(box.getByTestId('next-game-when')).toContainText(next.tip ? '(your time)' : 'time not set yet');
  } else {
    await expect(box.getByTestId('next-game-none')).toHaveText('No next game in the schedule yet.');
  }
  const line = box.getByTestId('missed-last');
  await expect(line).toHaveAttribute('data-game', missed.game.id);
  await expect(line).toHaveAttribute('title', "From the last game's box score. This is not an injury report.");
  const ids = await line.locator('li').evaluateAll((els) => els.map((e) => Number(e.getAttribute('data-player'))));
  expect(ids.sort()).toEqual(missed.out.map((p) => p.id).sort());
  for (const p of missed.out) await expect(line.locator(`li[data-player="${p.id}"]`)).toContainText(p.tag);
  return box;
}

test(`1,920 px: team page, ${TEAM}'s next game above the "Last game" card`, async ({ page }) => {
  const errors = trackErrors(page);
  mkdirSync('screenshots', { recursive: true });
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto(`/team/${TEAM}?s=${CURRENT}`);
  await settle(page);
  const box = await checkBox(page);
  const [a, b] = await Promise.all([box.boundingBox(), page.getByTestId('last-game').boundingBox()]);
  expect(a!.y + a!.height).toBeLessThanOrEqual(b!.y);
  await page.screenshot({ path: 'screenshots/rk44-team.png' });
  expect(errors).toEqual([]);
});

test(`1,920 px: player page, ${player.name}: the same box, beside the page`, async ({ page }) => {
  const errors = trackErrors(page);
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto(`/player/${TEAM}/${player.id}?s=${CURRENT}`);
  await settle(page);
  await expect(page.getByTestId('game-row').first()).toBeVisible();
  await checkBox(page);
  // The page's content keeps its old width; nothing of it lies under the column.
  const [col, grid] = await Promise.all([page.getByTestId('side-column').boundingBox(), page.getByTestId('player-grid').boundingBox()]);
  expect(grid!.x + grid!.width).toBeLessThanOrEqual(col!.x);
  expect(grid!.width).toBeGreaterThan(1000);
  await page.screenshot({ path: 'screenshots/rk44-player.png' });
  expect(errors).toEqual([]);
});

test('1,280 px: no box, no right column on either page', async ({ page }) => {
  for (const url of [`/team/${TEAM}?s=${CURRENT}`, `/player/${TEAM}/${player.id}?s=${CURRENT}`]) {
    await page.goto(url);
    await settle(page);
    await expect(page.getByTestId('game-square').first()).toBeVisible();
    await expect(page.getByTestId('next-game')).toHaveCount(0);
    await expect(page.getByTestId('side-column')).toHaveCount(0);
    await expect(page.getByTestId('player-table')).toHaveCount(0);
  }
});
