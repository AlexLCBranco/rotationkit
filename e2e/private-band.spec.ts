// RK-54 (private build): over the player page's rows stand only the bar, his average, the 4th-quarter line and one
// heading band; a bar's details are a pop-up; every row has his minutes per half; a square goes to its game.

import { test, expect, type Page } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import { playerFullQ4 } from '../src/domain/fullQ4.ts';
import { playerRR } from '../src/domain/restReturn.ts';
import type { Game } from '../src/domain/types.ts';
import { CURRENT, index, noSidewaysScroll, settle, trackErrors } from './helpers.ts';

const HIM = 1630558; // Davion Mitchell
const MITCHELL = `/player/MIA/${HIM}?s=${CURRENT}`;
const LAC = '0022600186'; // Nov 4 @ LAC: overtime

const open = async (page: Page, width: number, height: number, more = '') => {
  mkdirSync('screenshots', { recursive: true });
  await page.setViewportSize({ width, height });
  await page.goto(MITCHELL + more);
  await settle(page);
  await expect(page.getByTestId('game-row').first()).toBeVisible();
};

test('1920 x 950: the first row starts by 300 px, each box is over its quarter, band and bar stay', async ({ page }) => {
  const errors = trackErrors(page);
  await open(page, 1920, 950); // a 1080 screen with the browser's own bars, favourites on
  // (the row's cell, not the bar in it: a short bar's time stands over it and moves the bar down 11 px)
  expect((await page.getByTestId('game-row').first().locator('.strip').boundingBox())!.y).toBeLessThanOrEqual(300);

  for (const q of [1, 2, 3, 4]) {
    const b = (await page.locator(`[data-testid=sit-box][data-q="${q}"]`).boundingBox())!;
    // RK-72: exactly its quarter's block
    const block = (await page.getByTestId('game-row').first().locator(`[data-testid=quarter-block][data-period="${q}"]`).boundingBox())!;
    expect(Math.abs(b.x - block.x), `Q${q}`).toBeLessThanOrEqual(0.5);
    expect(Math.abs(b.width - block.width), `Q${q}`).toBeLessThanOrEqual(0.5);
  }
  await expect(page.getByTestId('half-line')).toHaveCount(0);
  // overtime: a fifth block, only in the game that had one
  await expect(page.locator(`[data-testid=game-row][data-game="${LAC}"]`).getByTestId('quarter-block')).toHaveCount(5);
  await expect(page.locator(`[data-testid=game-row]:not([data-game="${LAC}"])`).first().getByTestId('quarter-block')).toHaveCount(4);
  // the sentence and the squares start where the dates start
  const left = (await page.getByTestId('game-row').first().locator('.pv-when').boundingBox())!.x;
  for (const id of ['selection-label', 'player-squares']) expect(Math.abs((await page.getByTestId(id).boundingBox())!.x - left), id).toBeLessThanOrEqual(1);
  await page.screenshot({ path: 'screenshots/rk54-band.png' });

  await page.evaluate(() => scrollTo(0, 900));
  await expect(page.getByTestId('player-band')).toBeInViewport({ ratio: 1 });
  await expect(page.getByTestId('filter-chips')).toBeInViewport({ ratio: 1 });
  const [bar, band] = [(await page.locator('.pb').boundingBox())!, (await page.getByTestId('player-band').boundingBox())!];
  expect(Math.abs(band.y - (bar.y + bar.height))).toBeLessThanOrEqual(2);
  await page.screenshot({ path: 'screenshots/rk54-band-scrolled.png' });
  expect(errors).toEqual([]);
});

test('the 4th-quarter line has the two old counts; halves and overtime are said', async ({ page }) => {
  await open(page, 1900, 950);
  const games = index(CURRENT).filter((g) => g.home === 'MIA' || g.away === 'MIA').map((g) => JSON.parse(readFileSync(`data/${CURRENT}/games/${g.id}.json`, 'utf8')) as Game);
  const full = playerFullQ4(games, HIM, 'MIA');
  const rr = playerRR(games, HIM, 'MIA')!;
  await expect(page.getByTestId('fourth-line')).toContainText(`4th quarter: played all 12 minutes in ${full.full.size} of ${full.played} games · rested and came back to finish in ${rr.hits} of ${rr.close} close games`);
  await expect(page.getByTestId('player-avg-top')).toContainText('overtime 5:00 (1 game)');
  const row = page.locator(`[data-testid=game-row][data-game="${LAC}"]`);
  const sec = async (id: string) => {
    const [m, s] = (await row.getByTestId(id).innerText()).split(':').map(Number);
    return m! * 60 + s!;
  };
  expect(Math.abs((await sec('pv-half-1')) + (await sec('pv-half-2')) + 300 - (await sec('pv-min')))).toBeLessThanOrEqual(1);
});

test('a bar\'s details are a pop-up over it that moves nothing; only while pointed at', async ({ page }) => {
  await open(page, 1900, 950);
  await expect(page.getByTestId('readout')).toHaveCount(0);
  const row = page.getByTestId('game-row').nth(2);
  const before = (await row.boundingBox()) ?? (await row.locator('.track').boundingBox())!;
  const bar = row.getByTestId('pl-stint').first();
  await bar.hover();
  const pop = page.getByTestId('readout');
  await expect(pop).toHaveText(/^(Q1 \d+:\d\d → \d|In Q1 .* → out Q\d)/);
  const [p, b] = [(await pop.boundingBox())!, (await bar.boundingBox())!];
  expect(p.y + p.height).toBeLessThanOrEqual(b.y);
  expect(b.y - (p.y + p.height)).toBeLessThan(12);
  expect((await row.boundingBox()) ?? (await row.locator('.track').boundingBox())!).toEqual(before);
  await page.screenshot({ path: 'screenshots/rk54-pop.png' });
  await page.mouse.move(5, 5);
  await expect(pop).toHaveCount(0);
});

test('a square goes to its game and marks it; the legend names reasons', async ({ page }) => {
  await open(page, 1900, 950);
  await expect(page.getByTestId('squares-legend')).toContainText('healthy, not used');
  await expect(page.getByTestId('squares-legend')).toContainText('injured or away');
  await expect(page.locator('[data-testid=game-square][data-look=away]').first()).toHaveAttribute('title', /OUT/);
  await page.locator(`[data-testid=game-square][data-id="${LAC}"]`).click();
  const row = page.locator(`[data-testid=player-grid] .row[data-game="${LAC}"]`);
  await expect(row).toHaveAttribute('data-marked', '1');
  await expect(row.locator('.track')).toBeInViewport({ ratio: 1 });
  await expect(row).not.toHaveAttribute('data-marked', '1');
  const [r, band] = [(await row.locator('.track').boundingBox())!, (await page.getByTestId('player-band').boundingBox())!];
  expect(r.y).toBeGreaterThanOrEqual(band.y + band.height);
  // a game he missed has a row too
  const missed = page.locator('[data-testid=game-square][data-look=away]').first();
  const id = await missed.getAttribute('data-id');
  await missed.click();
  await expect(page.locator(`[data-testid=player-grid] .row[data-game="${id}"]`)).toHaveAttribute('data-marked', '1');
});

for (const [width, more] of [[1280, ''], [1280, '&show=q4'], [1024, ''], [960, ''], [1900, '&show=h2']] as const)
  test(`${width} px${more}: no box is cut or lies over another, no sideways scroll`, async ({ page }) => {
    await open(page, width, 900, more);
    const boxes = page.getByTestId('sit-box');
    await expect(boxes).toHaveCount(more === '&show=q4' ? 1 : more === '&show=h2' ? 2 : 4);
    const r = await boxes.evaluateAll((els) => els.map((e) => ({ l: e.getBoundingClientRect().left, r: e.getBoundingClientRect().right, cut: e.scrollWidth > e.clientWidth + 1 })));
    r.forEach((b, i) => {
      expect(b.cut, `box ${i}`).toBe(false);
      if (i) expect(b.l).toBeGreaterThanOrEqual(r[i - 1]!.r);
    });
    // the reason he missed a game stays in the bars' place, clear of the numbers
    const past = await page.getByTestId('player-grid').getByTestId('dnp-label').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().right - e.closest('.strip')!.getBoundingClientRect().right));
    for (const p of past) expect(p).toBeLessThanOrEqual(1);
    await noSidewaysScroll(page, 'player page');
    await page.screenshot({ path: `screenshots/rk54-${width}${more.replace('&show=', '-')}.png` });
  });

test('the copied picture has the bars as on the page: same width, every label in its place', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  // keep the picture's drawing (an SVG) to look into it
  await page.addInitScript(() => {
    const d = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src')!;
    Object.defineProperty(HTMLImageElement.prototype, 'src', {
      ...d,
      set(v: string) {
        if (v.startsWith('data:image/svg') && v.length > 50000) (window as unknown as { svg: string }).svg = v;
        d.set!.call(this, v);
      },
    });
  });
  await open(page, 1900, 950, '&w=10');
  const strip = page.getByTestId('game-row').first().locator('.strip');
  const width = (await strip.boundingBox())!.width;
  await page.getByTestId('copy-player').click();
  await page.waitForFunction(() => 'svg' in window);
  const copied = await page.evaluate(() => {
    const { svg } = window as unknown as { svg: string };
    const doc = new DOMParser().parseFromString(decodeURIComponent(svg.slice(svg.indexOf(',') + 1)), 'image/svg+xml');
    return parseFloat(/(?:^|; )width: ([\d.]+)px/.exec(doc.querySelector('[data-testid=game-row] .strip')!.getAttribute('style')!)![1]!);
  });
  expect(Math.abs(copied - width)).toBeLessThanOrEqual(1);
});
