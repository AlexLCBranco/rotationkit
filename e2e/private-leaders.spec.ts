// RK-50 (private build): Leaders opens on one night, "usually" beside the ranked number, the day bar, the game links.

import { test, expect, type Page } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import { dayShort, formatMin } from '../src/app/labels.ts';
import { nightLeaders, type QuartersFile } from '../src/domain/leaders.ts';
import { CURRENT, expectNoCutText, index, noSidewaysScroll, pickTeam, settle, trackErrors } from './helpers.ts';
import { CLE, LINE, nothingMissing, oneGameBehind } from './notLoadedData.ts';

const file = JSON.parse(readFileSync(`data/${CURRENT}/quarters.json`, 'utf8')) as QuartersFile;
const regular = { ...file, games: file.games.filter((g) => g[0].startsWith('002')) };
const days = [...new Set(index(CURRENT).map((e) => e.date))].sort();
const [before, last] = [days.at(-2)!, days.at(-1)!];
const OPTS = { part: 'q4', ot: false, sort: 'min', noGarbage: true } as const;
const want = (date: string, o: Partial<Parameters<typeof nightLeaders>[3]> = {}) => nightLeaders(file, regular, date, { ...OPTS, ...o });
const ids = (page: Page) => page.getByTestId('night-row').evaluateAll((els) => els.map((e) => `${e.getAttribute('data-rank')} ${e.getAttribute('data-player')}`));
const games = (page: Page) => page.getByRole('group', { name: 'Games' });

test.afterEach(({ page }) => page.unrouteAll({ behavior: 'ignoreErrors' }));
test.beforeEach(() => void mkdirSync('screenshots', { recursive: true }));

test('/leaders opens on Last night: 25 rows of the latest day, "usually", "Show all"', async ({ page }) => {
  const errors = trackErrors(page);
  await nothingMissing(page);
  await page.goto('/');
  await page.getByTestId('tab-leaders').click();
  await expect(page).toHaveURL(new RegExp(`/leaders\\?s=${CURRENT}$`));
  await settle(page);
  await expect(games(page).getByRole('button')).toHaveText(['Last night', 'Last 5', 'Last 10', 'Season']);
  await expect(games(page).getByRole('button', { name: 'Last night' })).toHaveAttribute('aria-pressed', 'true');
  const exp = want(last);
  await expect(page.getByTestId('night-row')).toHaveCount(Math.min(25, exp.length));
  expect(await ids(page)).toEqual(exp.slice(0, 25).map((r) => `${r.rank} ${r.id}`));
  const first = page.getByTestId('night-row').first();
  await expect(first).toContainText(formatMin(exp[0]!.min));
  await expect(first.getByTestId('night-usual')).toHaveText(exp[0]!.usual === null ? 'new' : formatMin(exp[0]!.usual));
  await page.screenshot({ path: 'screenshots/rk50-leaders.png', fullPage: true });
  if (exp.length > 25) {
    await page.getByTestId('night-show-all').click();
    await expect(page.getByTestId('night-row')).toHaveCount(exp.length);
  }
  await noSidewaysScroll(page, 'Leaders');
  await expectNoCutText(page, 'Leaders');
  expect(errors).toEqual([]);
});

test('◀ ▶ change the day and the address; back and reload keep it', async ({ page }) => {
  await nothingMissing(page);
  await page.goto(`/leaders?s=${CURRENT}`);
  await settle(page);
  await page.getByTestId('ln-prev').click();
  await expect(page).toHaveURL(new RegExp(`date=${before}`));
  await expect(games(page).getByRole('button').first()).toHaveText(dayShort(before));
  await expect.poll(() => ids(page)).toEqual(want(before).slice(0, 25).map((r) => `${r.rank} ${r.id}`));
  await page.reload();
  await expect(games(page).getByRole('button').first()).toHaveText(dayShort(before));
  await page.getByTestId('ln-next').click();
  await expect(page).not.toHaveURL(/date=/);
  await expect(games(page).getByRole('button').first()).toHaveText('Last night');
  await page.goBack();
  await expect(page).toHaveURL(new RegExp(`date=${before}`));
  await expect(games(page).getByRole('button').first()).toHaveText(dayShort(before));
  await page.keyboard.press('ArrowRight');
  await expect(page).not.toHaveURL(/date=/);
  // a day without games: Home's words, and the arrows still move
  await page.goto(`/leaders?s=${CURRENT}&date=2026-07-01`);
  await expect(page.getByTestId('ln-note')).toContainText('No games on Jul 1, 2026; showing');
  await page.getByTestId('ln-prev').click();
  await expect(page).toHaveURL(new RegExp(`date=${before}`));
});

test('the switches count for the night and for "usually"; the other choices still work', async ({ page }) => {
  await nothingMissing(page);
  await page.goto(`/leaders?s=${CURRENT}`);
  await settle(page);
  await page.getByRole('button', { name: 'Second half' }).click();
  await page.getByRole('checkbox', { name: 'Include overtime' }).check();
  await page.getByRole('checkbox', { name: 'Hide garbage time' }).uncheck();
  await page.locator('[data-testid=night-table] th.sortable button', { hasText: 'PTS' }).first().click();
  const exp = want(last, { part: 'h2', ot: true, noGarbage: false, sort: 'pts' });
  await expect.poll(() => ids(page)).toEqual(exp.slice(0, 25).map((r) => `${r.rank} ${r.id}`));
  await expect(page.getByTestId('night-usual').first()).toHaveText(exp[0]!.usual === null ? 'new' : exp[0]!.usual.toFixed(1));
  const team = exp[0]!.team;
  await pickTeam(page, 'leaders-team', team);
  await expect(page.getByTestId('night-row')).toHaveCount(exp.filter((r) => r.team === team).length);
  for (const [name, w] of [['Last 5', '5'], ['Last 10', '10'], ['Season', 'season']] as const) {
    await games(page).getByRole('button', { name }).click();
    await expect(page).toHaveURL(new RegExp(`w=${w}`));
    await expect(page.getByTestId('leaders-row').first()).toBeVisible();
    await expect(page.getByTestId('ln-prev')).toHaveCount(0);
  }
  await page.reload();
  await expect(games(page).getByRole('button', { name: 'Season' })).toHaveAttribute('aria-pressed', 'true');
});

// RK-51: no chart of dots, the table from the left edge, two columns with room for them.
for (const [width, cols] of [[1920, 2], [1280, 2], [1100, 1]] as const)
  test(`no dots chart at ${width} px; the table in ${cols} column(s), ranks continuing`, async ({ page }) => {
    await nothingMissing(page);
    await page.setViewportSize({ width, height: 900 });
    for (const [name, w, row] of [['night', '', 'night-row'], ['last5', '&w=5', 'leaders-row'], ['last10', '&w=10', 'leaders-row'], ['season', '&w=season', 'leaders-row']] as const) {
      await page.goto(`/leaders?s=${CURRENT}${w}`);
      await settle(page);
      await expect(page.getByTestId(row).first()).toBeVisible();
      await expect(page.getByTestId('leaders-scatter')).toHaveCount(0);
      await expect(page.getByTestId('leaders-dot')).toHaveCount(0);
      const box = page.getByTestId('leaders-cols');
      await expect(box).toHaveAttribute('data-cols', String(cols));
      await expect(box.locator('table')).toHaveCount(cols);
      expect((await box.boundingBox())!.x).toBeLessThanOrEqual(16);
      // side by side: both start at the same height, and nothing of a table is cut or needs a scroll
      const tables = await box.locator('.table-wrap').evaluateAll((els) => els.map((e) => ({ top: e.getBoundingClientRect().top, over: e.scrollWidth - e.clientWidth })));
      for (const t of tables) {
        expect(t.top).toBe(tables[0]!.top);
        expect(t.over, name).toBeLessThanOrEqual(0);
      }
      if (row === 'leaders-row') {
        const ranks = await page.getByTestId(row).evaluateAll((els) => els.map((e) => Number(e.querySelector('td')!.textContent)));
        expect(ranks).toEqual(ranks.map((_, i) => i + 1));
      }
      await noSidewaysScroll(page, name);
      await page.screenshot({ path: `screenshots/rk51-${name}-${width}.png` });
    }
  });

test("a row's game link opens that game: the 4th quarter, or the whole game for the second half", async ({ page }) => {
  await nothingMissing(page);
  await page.goto(`/leaders?s=${CURRENT}`);
  const r = want(last)[0]!;
  const e = index(CURRENT).find((x) => x.id === r.game)!;
  const link = page.getByTestId('night-game-link').first();
  await expect(link).toHaveText(r.home ? `vs ${e.away} ${e.hs}-${e.as}` : `@ ${e.home} ${e.as}-${e.hs}`);
  await link.click();
  await expect(page).toHaveURL(new RegExp(`/q4/${r.game}\\?.*t=${r.team}`));
  await page.goto(`/leaders?s=${CURRENT}&part=h2`);
  await page.getByTestId('night-game-link').first().click();
  await expect(page).toHaveURL(new RegExp(`/game/${want(last, { part: 'h2' })[0]!.game}\\?`));
});

test('a played game with no data yet is named over the table', async ({ page }) => {
  await oneGameBehind(page);
  await page.goto(`/leaders?s=${CURRENT}&date=2026-12-16`);
  await settle(page);
  await expect(page.getByTestId('night-missing')).toContainText(`${LINE}: `);
  await expect(page.getByTestId('night-missing')).toContainText('ORL');
  expect(CLE).toBeTruthy();
  await page.goto(`/leaders?s=${CURRENT}`);
  await settle(page);
  await expect(page.getByTestId('night-row').first()).toBeVisible();
  await expect(page.getByTestId('night-missing')).toHaveCount(0);
});

test('the "?" opens the help part, with a real example', async ({ page }) => {
  await page.goto(`/leaders?s=${CURRENT}`);
  await page.getByTestId('leaders-note').getByTestId('help-link').click();
  await expect(page).toHaveURL(/sec=lastnight/);
  await expect(page.getByTestId('help-night-rule')).toContainText('Each line is one player in one game.');
  await expect(page.getByTestId('help-example-night')).toContainText('He usually plays');
});
