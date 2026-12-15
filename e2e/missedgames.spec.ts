// RK-21: missed games are shown, never hidden inside an average. Expected values come from the committed data.

import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { buildAppearances } from '../src/domain/availability.ts';
import { gameMarks, missedTag } from '../src/domain/missedGames.ts';
import { selectGames, DEFAULT_FILTERS } from '../src/domain/patterns.ts';
import { shortDate } from '../src/app/labels.ts';
import type { Game, GameIndexEntry } from '../src/domain/types.ts';

const S = '2026-27';
const TY = 1629660; // Ty Jerome (MEM): out Dec 8 and Dec 12, 2026
const games = (JSON.parse(readFileSync(`data/${S}/index.json`, 'utf8')) as GameIndexEntry[])
  .filter((e) => e.id.startsWith('002') && (e.home === 'MEM' || e.away === 'MEM'))
  .map((e) => JSON.parse(readFileSync(`data/${S}/games/${e.id}.json`, 'utf8')) as Game);
const idx = buildAppearances(games);
const last5 = selectGames(games, S, 'MEM', { ...DEFAULT_FILTERS, window: 5 });
const expected = gameMarks([...last5.games].reverse(), 'MEM', TY, idx);
const sorted = [...games].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
const tag = missedTag(sorted, 'MEM', TY, idx);

test('Averages MEM last 5: Ty Jerome has one square per game (newest first) on all three tabs, hover names the dates', async ({ page }) => {
  await page.goto(`/team/MEM?s=${S}&w=5`);
  const block = page.getByTestId('team-block').first();
  for (const tab of ['Typical stints', 'Heat map', 'Game by game']) {
    await block.getByRole('button', { name: tab }).click();
    const row = block.locator(`[data-testid="player-row"][data-player="${TY}"]`);
    const squares = row.getByTestId('game-square');
    await expect(squares).toHaveCount(5);
    for (const [i, m] of expected.entries()) {
      await expect(squares.nth(i)).toHaveAttribute('data-status', m.status);
      await expect(squares.nth(i)).toHaveAttribute('title', new RegExp(`^${shortDate(m.game.date)} (vs|@) ${m.opp} · `));
    }
    // The legend says what the squares mean and that bars use games played only.
    await expect(block.getByTestId('squares-legend')).toContainText('bars: games played only');
    if (tag) await expect(row.getByTestId('missed-tag')).toHaveText(tag.text);
    else await expect(row.getByTestId('missed-tag')).toHaveCount(0);
  }
  // The owner's case, while Dec 8 and Dec 12 are still in MEM's last 5: 3 filled and 2 crossed, "out last 2".
  if (expected[0]!.game.date === '2026-12-12' && expected[1]!.game.date === '2026-12-08') {
    expect(expected.map((m) => m.status)).toEqual(['out', 'out', 'played', 'played', 'played']);
    expect(tag?.text).toBe('out last 2');
  }
  // Clicking a square opens that game.
  const first = block.locator(`[data-testid="player-row"][data-player="${TY}"]`).getByTestId('game-square').first();
  await first.click();
  await expect(page).toHaveURL(new RegExp(`/game/${expected[0]!.game.id}\\?`));
});

test('A player who played every game of the sample has no tag', async ({ page }) => {
  await page.goto(`/team/MEM?s=${S}&w=5`);
  const ids = last5.games.flatMap((g) => g.players.filter((p) => p.team === 'MEM' && p.played && p.stints.length).map((p) => p.id));
  const always = [...new Set(ids)].find((id) => ids.filter((x) => x === id).length === 5 && !missedTag(sorted, 'MEM', id, idx));
  test.skip(!always, 'no MEM player played all of the last 5');
  const row = page.getByTestId('team-block').first().locator(`[data-testid="player-row"][data-player="${always}"]`);
  await expect(row.getByTestId('game-square')).toHaveCount(5);
  await expect(row.locator('[data-status="played"]')).toHaveCount(5);
  await expect(row.getByTestId('missed-tag')).toHaveCount(0);
});

test('Player page: squares over the chosen games, and his missed games are thin "did not play · out" rows', async ({ page }) => {
  await page.goto(`/player/MEM/${TY}?s=${S}&w=5`);
  const sq = page.getByTestId('player-squares').getByTestId('game-square');
  await expect(sq).toHaveCount(5);
  for (const [i, m] of expected.entries()) await expect(sq.nth(i)).toHaveAttribute('data-status', m.status);
  const outs = expected.filter((m) => m.status === 'out');
  await expect(page.getByTestId('out-row')).toHaveCount(outs.length);
  for (const m of outs) {
    const r = page.locator(`[data-testid="out-row"][data-game="${m.game.id}"]`);
    await expect(r).toContainText(shortDate(m.game.date));
    await expect(r).toContainText('Did not play · out');
  }
  // Rows stay newest first with the out rows in their place.
  const order = await page.locator('[data-testid="player-grid"] .row').evaluateAll((els) => els.map((e) => e.querySelector('a')?.textContent ?? ''));
  expect(order.map((t) => t.replace(/\s+(vs|@)$/, ''))).toEqual(expected.filter((m) => m.status !== 'not-with-team').map((m) => shortDate(m.game.date)));
  if (tag) await expect(page.getByTestId('player-title').getByTestId('missed-tag')).toHaveText(tag.text);
});
