// RK-2: the Games list panel resizes like the Claude desktop sidebar — drag its right border narrower (never wider than
// the default), remembered across reloads, ↔ / double-click restore the default — and never scrolls sideways.
// RK-25: the default is as wide as every column needs (at most 600 px); narrower, whole tag columns hide from the right.

import { test, expect, type Page } from '@playwright/test';

// a window with room for the whole list beside the game (RK-71: a smaller one gives the list less, last test)
test.use({ viewport: { width: 1600, height: 900 } });

const CAP = 600;
const attr = (page: Page, a: string) => page.getByTestId('game-list').getAttribute(a).then(Number);
/** The minimum: what date | team | @/vs | opponent | W/L need, measured in the page's font. */
const minW = (page: Page) => attr(page, 'data-min');
/** The default (= widest) width. */
const maxW = (page: Page) => attr(page, 'data-max');

const width = (page: Page) => page.getByTestId('game-list').evaluate((e) => Math.round(e.getBoundingClientRect().width));
const mainWidth = (page: Page) => page.locator('.gv-main').evaluate((e) => Math.round(e.getBoundingClientRect().width));
/** Drag the border by dx px. */
async function drag(page: Page, dx: number) {
  const h = (await page.getByTestId('list-resize').boundingBox())!;
  const x = h.x + h.width / 2;
  const y = h.y + h.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx / 2, y, { steps: 4 });
  await page.mouse.move(x + dx, y, { steps: 4 });
  await page.mouse.up();
}
/** No horizontal overflow; no visible cell is clipped; the shown tag columns are the leftmost ones, whole, inside the
 *  list; the hidden ones show nothing. */
async function expectFits(page: Page) {
  const r = await page.evaluate(() => {
    const box = document.querySelector('[data-testid=game-list-rows]')!;
    const list = document.querySelector('[data-testid=game-list]')!.getBoundingClientRect();
    const visible = (e: Element) => getComputedStyle(e).visibility !== 'hidden';
    const clipped = [...document.querySelectorAll('.gl-table tbody td')].filter((td) => visible(td) && td.scrollWidth > td.clientWidth + 1).map((td) => td.textContent);
    const order = ['b2b', 'stretch', 'tv', 'rest'];
    const head = [...document.querySelectorAll('[data-testid=list-row]')][0]!;
    const shownCols = [...head.querySelectorAll<HTMLElement>('td.gl-k')].filter(visible).map((td) => td.dataset.col!);
    const allCols = [...head.querySelectorAll<HTMLElement>('td.gl-k')].map((td) => td.dataset.col!);
    const tags = [...document.querySelectorAll('.gl-k .chip-tag, .gl-k .chip-tif, .gl-k .badge, td.gl-k-rest .rest-days')].filter(visible).map((e) => e.getBoundingClientRect());
    return {
      sw: box.scrollWidth,
      cw: box.clientWidth,
      clipped,
      prefix: shownCols.join() === allCols.slice(0, shownCols.length).join() && allCols.every((c, i) => i === 0 || order.indexOf(c) > order.indexOf(allCols[i - 1]!)),
      inside: tags.every((b) => b.right <= list.right + 0.5),
      shown: shownCols.length,
    };
  });
  expect(r.sw).toBeLessThanOrEqual(r.cw);
  expect(r.clipped).toEqual([]);
  expect(r.prefix).toBe(true);
  expect(r.inside).toBe(true);
  return r.shown;
}

test.beforeEach(async ({ page }) => {
  await page.goto('/game/latest?t=HOU&s=2026-27');
  await page.evaluate(() => localStorage.removeItem('rk.listWidth'));
  await page.reload();
  await expect(page.getByTestId('list-row').first()).toBeVisible();
});

test('default width fits every column (at most 600); drag narrows it (game view widens), capped at the default and the minimum', async ({ page }) => {
  const MAX = await maxW(page);
  expect(MAX).toBe(Math.min(CAP, await attr(page, 'data-full')));
  expect(await width(page)).toBe(MAX);
  await expect(page.getByTestId('list-resize')).toHaveCSS('cursor', 'ew-resize');
  await expect(page.getByTestId('list-reset')).toHaveCount(0);
  // Every tag column when they all fit in 600 px; else the leftmost ones that fit (widths depend on the machine's font:
  // GitHub's runner draws wider text than Inter, and then the rest-days column hides).
  const all = (await attr(page, 'data-full')) <= CAP;
  const shown0 = await expectFits(page);
  if (all) expect(shown0).toBe(4);
  else {
    expect(shown0).toBeGreaterThanOrEqual(1);
    expect(shown0).toBeLessThan(4);
  }
  const main0 = await mainWidth(page);
  await drag(page, -40);
  expect(await width(page)).toBe(MAX - 40);
  expect(await mainWidth(page)).toBe(main0 + 40);
  await expectFits(page);
  // Never wider than the default.
  await drag(page, 200);
  expect(await width(page)).toBe(MAX);
  // Never narrower than the minimum.
  await drag(page, -500);
  const MIN = await minW(page);
  expect(MIN).toBeLessThan(400);
  expect(await width(page)).toBe(MIN);
  expect(await mainWidth(page)).toBe(main0 + MAX - MIN);
  expect(await expectFits(page)).toBe(0);
});

test('the width survives a reload; ↔ and double-click restore the default', async ({ page }) => {
  const MAX = await maxW(page);
  await drag(page, -50);
  expect(await width(page)).toBe(MAX - 50);
  await page.reload();
  await expect(page.getByTestId('list-row').first()).toBeVisible();
  expect(await width(page)).toBe(MAX - 50);
  await page.getByTestId('list-reset').click();
  expect(await width(page)).toBe(MAX);
  await expect(page.getByTestId('list-reset')).toHaveCount(0);
  await page.reload();
  await expect(page.getByTestId('list-row').first()).toBeVisible();
  expect(await width(page)).toBe(MAX);
  await drag(page, -60);
  expect(await width(page)).toBe(MAX - 60);
  await page.getByTestId('list-resize').dblclick();
  expect(await width(page)).toBe(MAX);
});

test('no horizontal overflow and no cut tag at many widths, for several teams and both seasons', async ({ page }) => {
  for (const [t, s] of [['HOU', '2026-27'], ['ORL', '2025-26'], ['LAL', '2026-27'], ['BOS', '2026-27']] as const) {
    await page.goto(`/game/latest?t=${t}&s=${s}`);
    await expect(page.getByTestId('list-row').first()).toBeVisible();
    const MIN = await minW(page);
    const MAX = await maxW(page);
    let last = -1;
    for (let w = MIN; w <= MAX; w += 23) {
      await page.evaluate((w) => localStorage.setItem('rk.listWidth', String(w)), w);
      await page.reload();
      await expect(page.getByTestId('list-row').first()).toBeVisible();
      expect(await width(page)).toBe(w);
      const shown = await expectFits(page);
      expect(shown).toBeGreaterThanOrEqual(last); // wider never shows fewer columns
      last = shown;
    }
  }
});

test('the collapse button still hides and shows the list, and the width is kept', async ({ page }) => {
  const MAX = await maxW(page);
  await drag(page, -30);
  await page.getByTestId('list-collapse').click();
  await expect(page.getByTestId('game-list')).toHaveCount(0);
  await page.getByTestId('list-expand').click();
  await expect(page.getByTestId('game-list')).toBeVisible();
  expect(await width(page)).toBe(MAX - 30);
});

test('narrowest: only date, game and W/L; the tag columns come back from the left when widened', async ({ page }) => {
  await drag(page, -500);
  const MIN = await minW(page);
  expect(await width(page)).toBe(MIN);
  const row = page.getByTestId('list-row').first(); // the latest game (RK-18: newest on top)
  await expect(row.locator('.gl-date')).toBeVisible();
  await expect(row.getByTestId('list-result')).toBeVisible();
  await expect(row.locator('td.gl-k')).toHaveCount(4);
  for (const td of await row.locator('td.gl-k').all()) await expect(td).toBeHidden();
  await expectFits(page);
  await drag(page, (await maxW(page)) - MIN);
  // Back at the default: every tag column when they all fit in 600 px, else the leftmost ones (expectFits checks they
  // are the leftmost, whole); never none.
  const shown = await expectFits(page);
  const tds = await row.locator('td.gl-k').all();
  if ((await attr(page, 'data-full')) <= CAP) expect(shown).toBe(4);
  else expect(shown).toBeGreaterThanOrEqual(1);
  for (const [i, td] of tds.entries()) await (i < shown ? expect(td).toBeVisible() : expect(td).toBeHidden());
});

test('RK-71: in a smaller window the list gives way, never the game; a bigger window gives it its width back', async ({ page }) => {
  const MAX = await maxW(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  await expect.poll(() => mainWidth(page)).toBeGreaterThanOrEqual(780);
  expect(await width(page)).toBeLessThan(MAX);
  await expectFits(page);
  // as wide as it may be here is no choice of his own: it does not stay narrow on the big screen
  await drag(page, -20);
  await drag(page, 300);
  await expect(page.getByTestId('list-reset')).toHaveCount(0);
  await page.setViewportSize({ width: 1600, height: 900 });
  await expect.poll(() => width(page)).toBe(MAX);
});
