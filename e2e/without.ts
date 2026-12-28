// RK-59: the same steps on a computer and on a phone. The team is the first whose last game was missed by two or more
// team-mates the player was on the floor with.

import { expect, type Page } from '@playwright/test';
import { missedLastGame, sharedFloor } from '../src/domain/nextGame.ts';
import type { Game } from '../src/domain/types.ts';
import { CURRENT, noSidewaysScroll, settle } from './helpers.ts';
import { nothingMissing } from './notLoadedData.ts';

export async function openOne(page: Page) {
  await nothingMissing(page);
  for (const team of ['MIA', 'BOS', 'LAL', 'OKC', 'DEN', 'NYK', 'PHI', 'DAL', 'CHI', 'ATL']) {
    const games = (await (await page.request.get(`/data/${CURRENT}/teams/${team}.json`)).json()) as Game[];
    const last = missedLastGame(games, team, CURRENT)!;
    const him = [...last.game.players].filter((p) => p.team === team && p.played).sort((a, b) => b.min - a.min)[0]!;
    const { picked, never } = sharedFloor(last.out, games, team, CURRENT, him.id);
    if (picked.length < 2) continue;
    await page.goto(`/player/${team}/${him.id}?s=${CURRENT}`);
    await settle(page);
    return { picked, never };
  }
  throw new Error('no team with two such players');
}

export async function clickIt(page: Page, tap = false) {
  const { picked, never } = await openOne(page);
  const b = page.getByTestId('without-them');
  await expect(b).toHaveText('See him without them');
  const title = (await b.getAttribute('title'))!;
  expect(/Left out/.test(title)).toBe(never.length > 0);
  await (tap ? b.tap() : b.click());
  await expect(page).toHaveURL(new RegExp(`p=${picked.map((p) => p.id).join(',')}&m=without`));
  await expect(b).toHaveAttribute('aria-pressed', 'true');
  await noSidewaysScroll(page, 'player page');
  const n = Number(/based on (\d+) game/.exec(await page.getByTestId('selection-label').innerText())![1]);
  if (n < 5) await expect(page.getByTestId('low-sample')).toContainText(n ? `Only ${n} game` : 'No games');
  return { picked, n };
}
