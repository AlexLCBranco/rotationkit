// RK-52 (private build): the player page's left column (the player, his next game, who missed the last one, the roster)
// stays on screen while the games scroll. The clock stands on the day after the last loaded game (nothingMissing).

import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { missedLastGame } from '../src/domain/nextGame.ts';
import type { Game } from '../src/domain/types.ts';
import { CURRENT, expectNoCutText, noSidewaysScroll, settle, trackErrors } from './helpers.ts';
import { nothingMissing } from './notLoadedData.ts';

const MITCHELL = `/player/MIA/1630558?s=${CURRENT}`;

test('the name, the roster and "Next:" stay in view at the bottom of the games; a missed player says why', async ({ page }) => {
  const errors = trackErrors(page);
  mkdirSync('screenshots', { recursive: true });
  await page.setViewportSize({ width: 1900, height: 950 });
  await nothingMissing(page);
  await page.goto(MITCHELL);
  await settle(page);
  await expect(page.getByTestId('game-row').first()).toBeVisible();
  await expect(page.getByTestId('next-game')).toHaveCount(0); // the old box
  await expect(page.getByTestId('next-line')).toHaveText(/^Next: (tonight|today|tomorrow|[A-Z][a-z]{2}, [A-Z][a-z]{2} \d+)(, time not set yet,| \d+:\d\d [AP]M) (vs|@) [A-Z]{3} \((home|away)\)$/);

  // the column is left of the filters, which start at its top
  const side = (await page.getByTestId('player-side').boundingBox())!;
  const chips = (await page.getByTestId('filter-chips').boundingBox())!;
  expect(side.x + side.width).toBeLessThan(chips.x);
  expect(Math.abs(side.y - chips.y)).toBeLessThan(12);

  // who missed the last game: the box score's list, each one's reason in the hover
  const games = (await (await page.request.get(`/data/${CURRENT}/teams/MIA.json`)).json()) as Game[];
  const last = missedLastGame(games, 'MIA', CURRENT)!;
  await expect(page.getByTestId('missed-player')).toHaveCount(last.out.length);
  for (const p of last.out) await expect(page.locator(`[data-testid=missed-player][data-player="${p.id}"]`)).toHaveAttribute('title', p.tag + (p.detail ? `: ${p.detail}` : ''));
  if (last.out.length) await expect(page.getByTestId('missed-note')).toHaveAttribute('title', "From the last game's box score. This is not an injury report. Tonight's list may be different.");

  await page.getByTestId('game-row').last().scrollIntoViewIfNeeded();
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(500);
  for (const id of ['player-title', 'next-line', 'roster']) await expect(page.getByTestId(id)).toBeInViewport({ ratio: 1 });
  await expect(page.locator('[data-testid=roster-player][aria-current=true]')).toBeInViewport({ ratio: 1 });
  await page.screenshot({ path: 'screenshots/rk52-column.png' });
  expect(errors).toEqual([]);
});

test('a small window: the roster scrolls inside the column, the player stays at its top; the longest names on one line', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 620 });
  await page.goto(`/player/OKC/1628983?s=${CURRENT}`); // Gilgeous-Alexander: the longest family name of the league
  await settle(page);
  await expect(page.getByTestId('roster-player').first()).toBeVisible();
  const roster = page.getByTestId('roster');
  const [inner, outer] = await roster.evaluate((e) => [e.scrollHeight, e.clientHeight]);
  expect(inner!).toBeGreaterThan(outer!);
  await roster.evaluate((e) => (e.scrollTop = e.scrollHeight));
  await expect(page.getByTestId('roster-player').last()).toBeInViewport({ ratio: 1 });
  await expect(page.getByTestId('player-title')).toBeInViewport({ ratio: 1 });
  const rows = await page.getByTestId('roster-player').evaluateAll((els) => els.map((e) => [e.getBoundingClientRect().height, e.scrollWidth - e.clientWidth, e.querySelector('a')!.scrollWidth - e.querySelector('a')!.clientWidth]));
  for (const [h, over, cut] of rows) expect([h! < 26, over! <= 0, cut! <= 0]).toEqual([true, true, true]);
  await noSidewaysScroll(page, 'player page');
  await expectNoCutText(page, 'player page');
});
