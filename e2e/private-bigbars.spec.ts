// RK-45 (private build): the player page's rotation bars are the page. No "His games" table, no right column; "Next
// game" beside his name; bars twice as tall, 14 px text. The public build keeps the old page (playertable, nextgame).

import { test, expect, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { settle, trackErrors } from './helpers.ts';

const URL = '/player/WAS/1629027?s=2026-27'; // Trae Young, the owner's picture
/** The old page at 1900 px (public build, same player): bars 22 px tall; side column 420 px + 24 px gap. */
const OLD = { track: 22, content: 1348, side: 420 };

/** Labels cut off, or pieces of 2:00 or more with no time inside, beside or above them. */
const badLabels = (page: Page) =>
  page.getByTestId('player-grid').locator('.track').evaluateAll((tracks) =>
    tracks.flatMap((t) => {
      const bad: string[] = [];
      const box = t.getBoundingClientRect();
      for (const l of t.querySelectorAll<HTMLElement>('[data-testid=pl-stint-label], [data-testid=pl-stint-out]')) {
        const r = document.createRange();
        r.selectNodeContents(l);
        const text = r.getBoundingClientRect();
        const holder = (l.closest('.bar-part') ?? l.closest('.bar') ?? t).getBoundingClientRect();
        if (text.left < holder.left - 0.5 || text.right > holder.right + 0.5) bad.push(`cut: ${l.textContent}`);
        if (getComputedStyle(l).fontSize !== '14px') bad.push(`size: ${l.textContent} ${getComputedStyle(l).fontSize}`);
      }
      // every bar of 2:00 or more: its time inside, or its own label beside / above it
      const long = [...t.querySelectorAll('[data-testid=pl-stint]')].filter((b) => Number(/· (\d+):\d\d/.exec(b.getAttribute('aria-label') ?? '')?.[1] ?? 0) >= 2);
      const bare = long.filter((b) => !b.querySelector('[data-testid=pl-stint-label]'));
      const free = [...t.querySelectorAll('[data-testid=pl-stint-out]')].map((o) => o.getBoundingClientRect());
      for (const b of bare) {
        const r = b.getBoundingClientRect();
        const i = free.findIndex((o) => o.left <= r.right + 8 && o.right >= r.left - 8);
        if (i < 0) bad.push(`no time: ${b.getAttribute('aria-label')}`);
        else free.splice(i, 1);
      }
      return box.width ? bad : ['no width'];
    }),
  );

test('1900 x 870: the bars take the whole width, twice as tall, 14 px, nothing cut', async ({ page }) => {
  const errors = trackErrors(page);
  mkdirSync('screenshots', { recursive: true });
  await page.setViewportSize({ width: 1900, height: 870 });
  await page.goto(URL);
  await settle(page);
  const rows = page.getByTestId('game-row');
  await expect(rows.first()).toBeVisible();
  await expect(page.getByTestId('player-table')).toHaveCount(0);
  await expect(page.getByText('His games', { exact: true })).toHaveCount(0);
  await expect(page.getByTestId('side-column')).toHaveCount(0);

  // the content is wider than the old page by at least the side column
  const layout = (await page.locator('.pl-layout').boundingBox())!;
  expect(layout.width).toBeGreaterThanOrEqual(OLD.content + OLD.side);
  const grid = (await page.getByTestId('player-grid').boundingBox())!;
  expect(grid.x + grid.width).toBeGreaterThan(1900 - 40);
  for (const h of await page.getByTestId('player-grid').locator('.track').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height))) expect(h).toBeGreaterThanOrEqual(OLD.track * 2);
  expect(await badLabels(page)).toEqual([]);

  // "Next game" is right of his name and above the filters
  const [name, box, filters] = [(await page.getByTestId('player-title').boundingBox())!, (await page.getByTestId('next-game').boundingBox())!, layout];
  expect(box.x).toBeGreaterThan(name.x + name.width);
  expect(box.y).toBeLessThan(name.y + name.height);
  expect(box.y + box.height).toBeLessThanOrEqual(filters.y);
  expect(box.x + box.width).toBeLessThanOrEqual(1900);
  await expect(page.getByTestId('missed-last')).toBeVisible();

  // the averages, right above the bars' header, same numbers as the line under the list
  const avg = page.getByTestId('player-avg-top');
  await expect(avg).toHaveText(/^Average · \d+ games played: \d+:\d\d min · [\d.]+ pts · [\d.]+ reb · [\d.]+ ast$/);
  await expect(avg).toContainText(await page.getByTestId('avg-pts').innerText());
  const a = (await avg.boundingBox())!;
  expect(a.y + a.height).toBeLessThanOrEqual(grid.y);
  expect(grid.y - (a.y + a.height)).toBeLessThan(20);
  await page.screenshot({ path: 'screenshots/rk45-big-bars.png' });
  expect(errors).toEqual([]);
});

for (const width of [1280, 1900])
  test(`${width} px: date, box score button and tags stay on one line in every row`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(URL);
    await settle(page);
    await expect(page.getByTestId('game-row').first()).toBeVisible();
    const heights = await page.locator('.pv-game').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height));
    expect(Math.max(...heights)).toBeLessThan(32);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await expect(page.getByTestId('player-table')).toHaveCount(0);
  });
