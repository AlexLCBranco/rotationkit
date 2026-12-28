// RK-36 (desktop): copy as picture. A game chart's copy is one PNG wider than 1,200 px holding the whole chart and a
// title line; the button says "Copied" and comes back; the picture has no button, hover card or cursor line in it:
// a copy taken with all three on screen is pixel-identical to one taken with none of them. Then the other places
// (team chart, 4th quarter, player chart, day card) each copy a picture.

import { test, expect, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { settle, trackErrors } from './helpers.ts';

const GAME = '/game/0022500020?t=IND&s=2025-26';

/** The clipboard's picture: size, a digest of its pixels, and the clipboard's formats. */
async function clipboardPicture(page: Page) {
  return page.evaluate(async () => {
    const items = await navigator.clipboard.read();
    const item = items.find((i) => i.types.includes('image/png'));
    if (!item) return null;
    const bmp = await createImageBitmap(await item.getType('image/png'));
    const c = new OffscreenCanvas(bmp.width, bmp.height);
    const ctx = c.getContext('2d')!;
    ctx.drawImage(bmp, 0, 0);
    const px = ctx.getImageData(0, 0, bmp.width, bmp.height).data;
    const digest = [...new Uint8Array(await crypto.subtle.digest('SHA-256', px))].map((b) => b.toString(16).padStart(2, '0')).join('');
    const blob = await item.getType('image/png');
    const png = btoa(Array.from(new Uint8Array(await blob.arrayBuffer()), (x) => String.fromCharCode(x)).join(''));
    return { width: bmp.width, height: bmp.height, digest, png, items: items.length, types: items.flatMap((i) => i.types) };
  });
}
const clearClipboard = (page: Page) => page.evaluate(() => navigator.clipboard.writeText(''));

test.beforeEach(async ({ context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
});

test('game chart: one PNG wider than 1,200 px, "Copied" and back, no button / hover card / cursor line in it', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto(GAME);
  await settle(page);
  // the dashed "usual" outlines load after the chart: both copies are of the whole chart, so wait for them
  await expect(page.getByTestId('usual-stint').first()).toBeAttached();
  const button = page.getByTestId('copy-game');
  await expect(button).toHaveAttribute('title', "Copy this game's chart, both teams, as a picture");
  // hover a stint: the hover card and the cursor line are on screen, then copy from the keyboard (the mouse stays)
  await page.getByTestId('stint').first().hover();
  await expect(page.getByTestId('chart-tip')).toBeVisible();
  await expect(page.getByTestId('cursor-line')).toBeVisible();
  await button.focus();
  await page.keyboard.press('Enter');
  await expect(button).toHaveText('Copied');
  await expect(page.getByTestId('chart-tip')).toBeVisible();
  const a = (await clipboardPicture(page))!;
  expect(a.items).toBe(1);
  expect(a.width).toBeGreaterThan(1200);
  // the whole chart (4× sharp) plus the title line on top
  // the chart scrolls sideways in its box at 1,280 px: the picture holds all of it (its scroll width), never cut
  const [sw, h] = await page.getByTestId('game-chart').evaluate((e) => [e.scrollWidth, e.getBoundingClientRect().height]);
  expect(Math.abs(a.width - sw * 4)).toBeLessThanOrEqual(4);
  expect(a.height / 4).toBeGreaterThan(h! + 20);
  mkdirSync('screenshots', { recursive: true });
  writeFileSync('screenshots/copy-game.png', Buffer.from(a.png, 'base64'));
  await expect(page.locator('.copy-title')).toHaveCount(0);
  await expect(button).not.toHaveText('Copied', { timeout: 4000 });
  // same copy with nothing on top: mouse away (no card, no line), the button invisible
  await page.mouse.move(2, 2);
  await expect(page.getByTestId('chart-tip')).toHaveCount(0);
  await expect(page.getByTestId('cursor-line')).toHaveCount(0);
  await clearClipboard(page);
  await button.evaluate((b) => (b.style.opacity = '0'));
  await button.focus();
  await page.keyboard.press('Enter');
  await expect(button).toHaveText('Copied');
  const b = (await clipboardPicture(page))!;
  expect([b.width, b.height]).toEqual([a.width, a.height]);
  expect(b.digest, 'the picture must not change with the button, hover card or cursor line on screen').toBe(a.digest);
  console.log(`RK-36 game chart picture: ${a.width} × ${a.height} px; clipboard formats: ${a.types.join(', ')}`);
  expect(errors).toEqual([]);
});

test('every place copies a picture: team chart, 4th quarter, player chart, day card', async ({ page }) => {
  const errors = trackErrors(page);
  const copy = async (testId: string, nth = 0) => {
    await clearClipboard(page);
    const b = page.getByTestId(testId).nth(nth);
    await b.click();
    await expect(b).toHaveText('Copied');
    const p = (await clipboardPicture(page))!;
    expect(p, testId).not.toBeNull();
    expect(p.width, testId).toBeGreaterThan(600);
    return p;
  };
  await page.goto(GAME);
  await settle(page);
  await expect(page.getByTestId('copy-team')).toHaveCount(2);
  await expect(page.getByTestId('copy-team').first()).toHaveAttribute('title', /^Copy the .+ chart as a picture$/);
  const t = await copy('copy-team', 1);
  console.log(`RK-36 team chart picture: ${t.width} × ${t.height} px`);
  await page.goto('/q4/0022500020?t=IND&s=2025-26');
  await settle(page);
  const q = await copy('copy-q4');
  console.log(`RK-36 4th quarter picture: ${q.width} × ${q.height} px`);
  await page.goto('/player/ORL/1631094?s=2025-26');
  await settle(page);
  const p = await copy('copy-player');
  console.log(`RK-36 player chart picture: ${p.width} × ${p.height} px`);
  await page.goto('/?date=2025-11-10&s=2025-26');
  await settle(page);
  const url = page.url();
  const c = await copy('copy-card');
  expect(page.url(), 'the copy button never opens the game').toBe(url);
  console.log(`RK-36 day card picture: ${c.width} × ${c.height} px`);
  expect(errors).toEqual([]);
});
