// RK-55 (private build): the First change boxes say what he really does in each quarter, each line with its games; a click
// on a line lists only its games; Averages shows the first line and keeps its row height.

import { test, expect, type Page } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import { DEFAULT_FILTERS, selectGames } from '../src/domain/patterns.ts';
import { FIRST_NAMES } from '../src/app/patternNames.ts';
import { otherGames, quarterBoxes } from '../src/domain/quarterPatterns.ts';
import type { Game } from '../src/domain/types.ts';
import { CURRENT, index, noSidewaysScroll, settle, trackErrors } from './helpers.ts';

const HIM = 1630558; // Davion Mitchell, the player of the owner's picture
const PAGE = `/player/MIA/${HIM}?s=${CURRENT}`;
const LINE = /^(Whole quarter|Mitchell minutes · \d+:\d0 to \d+:\d0|Starts, sits at \d+:\d0|Comes in at \d+:\d0, finishes|Comes in at \d+:\d0, sits at \d+:\d0|Did not play it|Other) · \d+ games?$/;

const boxes = () => {
  const games = index(CURRENT).filter((g) => g.home === 'MIA' || g.away === 'MIA').map((g) => JSON.parse(readFileSync(`data/${CURRENT}/games/${g.id}.json`, 'utf8')) as Game);
  return quarterBoxes(selectGames(games, CURRENT, 'MIA', DEFAULT_FILTERS), HIM, FIRST_NAMES);
};
const open = async (page: Page, url: string, width = 1900) => {
  mkdirSync('screenshots', { recursive: true });
  await page.setViewportSize({ width, height: 950 });
  await page.goto(url);
  await settle(page);
};
const listed = (page: Page) => page.getByTestId('game-row').evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.game!));

test("the picture's case: no box has \"in\" and \"sits\" as two lines; every line is a whole pattern with its games", async ({ page }) => {
  const errors = trackErrors(page);
  await open(page, PAGE);
  const want = boxes();
  for (const b of want) {
    const texts = await page.locator(`[data-testid=sit-box][data-q="${b.period}"]`).getByTestId('pattern-line').allInnerTexts();
    expect(texts.length).toBeGreaterThan(0);
    expect(texts.length).toBeLessThanOrEqual(4);
    for (const t of texts) expect(t.replace(/\s+/g, ' ')).toMatch(LINE);
    // the counts add up to the games he played
    expect(texts.reduce((n, t) => n + Number(/(\d+) games?$/.exec(t)![1]), 0)).toBe(b.of);
  }
  await expect(page.getByTestId('player-avg-top')).toHaveAttribute('data-games', String(want[0]!.of));
  await expect(page.getByTestId('sit-key')).toHaveAttribute('title', /The clock is the time left in the quarter.*\nExample: "/);
  expect(errors).toEqual([]);
});

test('a click on a line lists only its games; the chip, a second click and ← list all again', async ({ page }) => {
  await open(page, PAGE);
  const q4 = boxes()[3]!;
  const first = q4.lines[0]!;
  const all = await listed(page);
  const rows = page.getByTestId('game-row');
  const line = page.locator(`[data-testid=sit-box][data-q="4"] [data-testid=pattern-line]`);
  const averages = await page.getByTestId('player-avg-top').innerText();

  await line.first().click();
  await expect(page).toHaveURL(new RegExp(`[?&]fc=q4-${first.kind}`));
  await expect(rows).toHaveCount(first.games.length);
  expect((await listed(page)).sort()).toEqual([...first.games].sort());
  await expect(page.getByTestId('out-row')).toHaveCount(0);
  const chip = page.getByTestId('pattern-chip');
  await expect(chip).toHaveText(/^Q4: [A-Za-z, ]+ ×$/);
  await expect(line.first()).toHaveAttribute('aria-current', 'true');
  // the boxes and the averages stay over all his games; a square of a game that is not listed cannot be clicked
  expect(await page.getByTestId('player-avg-top').innerText()).toBe(averages);
  await expect(page.locator('[data-testid=game-square]:not([disabled])')).toHaveCount(first.games.length);
  await page.screenshot({ path: 'screenshots/rk55-picked.png' });

  await chip.click();
  await expect(rows).toHaveCount(all.length);
  await expect(chip).toHaveCount(0);
  await page.goBack();
  await expect(rows).toHaveCount(first.games.length);
  await page.reload();
  await expect(rows).toHaveCount(first.games.length);
  await line.first().click();
  await expect(rows).toHaveCount(all.length);
  await expect(page).not.toHaveURL(/fc=/);

  // "Other": its hover lists the patterns in it
  const other = otherGames(q4);
  const o = line.filter({ hasText: 'Other' });
  await expect(o).toHaveAttribute('title', new RegExp(` · ${q4.other[0]!.games.length} games?\\n`));
  await o.click();
  await expect(rows).toHaveCount(other.length);
  await expect(chip).toHaveText('Q4: other ×');
  // another player starts with all his games
  await expect(page.locator('[data-testid=roster-player] a').nth(1)).not.toHaveAttribute('href', /fc=/);
});

test('a picked line no game fits says so, and the chip still takes it off', async ({ page }) => {
  await open(page, `${PAGE}&w=5&fc=q1-none`);
  await expect(page.getByTestId('player-grid')).toContainText('No game like this with these filters.');
  await expect(page.getByTestId('game-row')).toHaveCount(0);
  await page.getByTestId('pattern-chip').click();
  await expect(page.getByTestId('game-row').first()).toBeVisible();
});

for (const width of [1280, 1900])
  test(`Averages at ${width} px: the first line only, the rest in the hover, rows as high as before`, async ({ page }) => {
    await open(page, `/team/MIA?s=${CURRENT}`, width);
    const table = page.getByTestId('averages-table');
    const row = table.locator(`[data-testid=avg-row][data-player="${HIM}"]`);
    const want = boxes();
    for (const b of want) {
      const cell = row.locator(`[data-testid=sit-cell][data-q="${b.period}"]`);
      await expect(cell).toHaveText(`${b.lines[0]!.words} · ${b.lines[0]!.games.length} games`);
      expect(await cell.getAttribute('title')).toBe(b.title);
    }
    // two lines of words at most (31 px; a letter wider elsewhere may cost one row a line)
    const heights = await table.getByTestId('avg-row').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height));
    expect(heights.filter((h) => h > 42).length, heights.join()).toBeLessThanOrEqual(1);
    const [sw, cw] = await table.locator('xpath=..').evaluate((el) => [el.scrollWidth, el.clientWidth]);
    expect(sw).toBeLessThanOrEqual(cw! + 1);
    await noSidewaysScroll(page, 'averages');
    await table.scrollIntoViewIfNeeded();
    await page.screenshot({ path: `screenshots/rk55-averages-${width}.png` });
  });

test('the help page says how the boxes and "rest and return" differ', async ({ page }) => {
  await open(page, '/help?sec=fullq4');
  await expect(page.getByTestId('help-rest-rules')).toContainText('only close games where he then stayed on the court for the last 2:00');
});
