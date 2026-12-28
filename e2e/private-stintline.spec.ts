// RK-57 (private build): pointing at a bar says his whole line for that stretch in three short lines; Settings switches a
// number off; a row's Min says the whole game; the average line has FG, 3P and TO.

import { test, expect, type Page } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import { CURRENT, noSidewaysScroll, settle, trackErrors } from './helpers.ts';
import { countLetters, gameLineOf } from '../src/domain/stintLine.ts';
import type { Game } from '../src/domain/types.ts';

const HIM = 1630558; // Davion Mitchell
const PLAYER = `/player/MIA/${HIM}?s=${CURRENT}`;
const read = (id: string) => JSON.parse(readFileSync(`data/${CURRENT}/games/${id}.json`, 'utf8')) as Game;
const pop = (page: Page) => page.getByTestId('readout');

async function open(page: Page) {
  mkdirSync('screenshots', { recursive: true });
  await page.setViewportSize({ width: 1900, height: 950 });
  await page.goto(PLAYER);
  await page.getByTestId('pl-stint').first().waitFor();
  await settle(page);
}

/** His newest game whose first bar is one stint (no run over a quarter break), with the numbers. */
async function firstBar(page: Page) {
  for (const row of await page.getByTestId('game-row').all()) {
    const g = read((await row.getAttribute('data-game'))!);
    const p = g.players.find((x) => x.id === HIM)!;
    const [a, b] = p.stints;
    if (p.played && a && a[1] < 720 && a[1] > a[0] && b && g.stintLine && !p.lineBox) return { row, g, p, n: countLetters((p.lineS ?? '').split(',')[0]!) };
  }
  throw new Error('no such game');
}

test('three lines over a bar, right for that stretch; "Turnovers" off in Settings takes it away, and stays off', async ({ page }) => {
  const errors = trackErrors(page);
  await open(page);
  const { row, p, n } = await firstBar(page);
  const bar = row.getByTestId('pl-stint').first();
  await bar.hover();
  const lines = (await pop(page).innerText()).split('\n');
  expect(lines).toHaveLength(4);
  expect(lines[0]).toMatch(/^Q1 \d+:\d\d → \d+:\d\d · \d+:\d\d on the floor$/);
  expect(lines[1]).toBe(`${p.ptsS?.[0] ?? 0} pt${p.ptsS?.[0] === 1 ? '' : 's'} · ${n.fgm}-${n.fga} FG${n.fga ? ` (${Math.round((100 * n.fgm) / n.fga)}%)` : ''} · ${n.tpm}-${n.tpa} 3P · ${n.ftm}-${n.fta} FT`);
  expect(lines[2]).toContain(`${n.ast} ast · ${n.oreb + n.dreb} reb · ${n.tov} TO · `);
  expect(lines[2]).toMatch(/ · \+\/- (0|[+−]\d+)$/);
  expect(lines[3]).toMatch(/^Click: /);
  await page.screenshot({ path: 'screenshots/rk57-pop.png' });

  await page.getByTestId('readout-settings').click();
  const list = page.getByTestId('readout-numbers');
  await expect(list.getByRole('checkbox')).toHaveCount(6);
  for (const c of await list.getByRole('checkbox').all()) await expect(c).toBeChecked();
  await page.screenshot({ path: 'screenshots/rk57-settings.png' });
  await page.getByTestId('readout-number-tov').uncheck();
  await page.keyboard.press('Escape');
  await bar.hover();
  await expect(pop(page)).toContainText(' reb · ');
  await expect(pop(page)).not.toContainText(' TO');
  await page.reload();
  await page.getByTestId('pl-stint').first().waitFor();
  await settle(page);
  await row.getByTestId('pl-stint').first().hover();
  await expect(pop(page)).toContainText(' FG');
  await expect(pop(page)).not.toContainText(' TO');
  expect(errors).toEqual([]);
});

test("a row's Min says his whole game; the average line has FG, 3P and TO", async ({ page }) => {
  await open(page);
  await expect(page.getByTestId('avg-shots')).toHaveText(/^FG \d+% · 3P \d+% · \d+\.\d TO$/);
  const { row, g, p } = await firstBar(page);
  const n = gameLineOf(g, p)!;
  await row.getByTestId('pv-min').hover();
  const hint = page.getByTestId('hint');
  await expect(hint).toContainText('Whole game: ');
  await expect(hint).toContainText(`${p.pts} pt`);
  await expect(hint).toContainText(`${n.fgm}-${n.fga} FG`);
  await expect(hint).toContainText(`${n.ast} ast · ${n.oreb + n.dreb} reb · ${n.tov} TO`);
  await expect(page.getByTestId('hint-click')).toHaveText("Click: open this game's rotation chart");
  await page.screenshot({ path: 'screenshots/rk57-min.png' });
  await noSidewaysScroll(page, 'player page');
});

test('a game without the numbers says so; the average line says for how many games they are there', async ({ page }) => {
  await page.route(`**/data/${CURRENT}/teams/MIA.json`, async (route) => {
    const games = (await (await route.fetch()).json()) as Game[];
    const last = games.filter((g) => g.players.some((p) => p.id === HIM && p.played)).at(-1)!;
    delete last.stintLine;
    for (const p of last.players) delete p.lineS;
    await route.fulfill({ json: games });
  });
  await open(page);
  await expect(page.getByTestId('avg-shots')).toHaveText(/^shots and turnovers known for \d+ of \d+ games$/);
  await page.getByTestId('game-row').first().getByTestId('pl-stint').first().hover();
  const lines = (await pop(page).innerText()).split('\n');
  expect(lines[1]).toMatch(/^\d+ pts? · shots and turnovers not available for this game$/);
  expect(lines[2]).toMatch(/^(no fouls|\d fouls? \(.*\)) · \+\/- /);
});

test('the game chart: the same three lines in its readout, and the same switches', async ({ page }) => {
  await page.setViewportSize({ width: 1900, height: 950 });
  await page.goto(`/game/0022600085?t=ORL`);
  await page.getByTestId('stint').first().waitFor();
  await settle(page);
  await page.getByTestId('stint').first().hover();
  const box = page.getByTestId('readout-stint');
  const lines = (await box.innerText()).split('\n');
  expect(lines).toHaveLength(3);
  expect(lines[0]).toMatch(/^.+: Q1 12:00 → \d+:\d\d · \d+:\d\d on the floor/);
  expect(lines[1]).toMatch(/^\d+ pts? · \d+-\d+ FG( \(\d+%\))? · \d+-\d+ 3P · \d+-\d+ FT$/);
  expect(lines[2]).toMatch(/^\d+ ast · \d+ reb · \d+ TO · .+ · \+\/- /);
  await page.screenshot({ path: 'screenshots/rk57-game.png' });
  await page.getByTestId('readout-settings').click();
  await page.getByTestId('readout-number-tov').uncheck();
  await page.keyboard.press('Escape');
  await page.getByTestId('stint').first().hover();
  await expect(box).toContainText(' reb · ');
  await expect(box).not.toContainText(' TO');
});
