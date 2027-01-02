// RK-72: the quarters are separate blocks, each under its quarter's name, on every chart that draws a whole game.

import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { settle } from './helpers.ts';
import { blocksUnderNames, CHARTS } from './quarters.ts';

for (const [name, address, names, rows, button] of CHARTS)
  test(`${name}: each block is under its quarter's name; the halftime gap is wider`, async ({ page }) => {
    mkdirSync('screenshots', { recursive: true });
    await page.goto(address);
    await settle(page);
    if (button) await page.getByRole('button', { name: button }).click();
    await blocksUnderNames(page, names, rows);
    await page.screenshot({ path: `screenshots/rk72-${name}.png` });
  });

test('a label over a gap has room for its digits in a font whose "1" is narrow (Inter, on GitHub\'s machine)', async ({ page }) => {
  // The bars draw every digit equally wide; a canvas measures the font's own "1", which Inter has much narrower.
  await page.addInitScript(() => {
    const real = CanvasRenderingContext2D.prototype.measureText;
    CanvasRenderingContext2D.prototype.measureText = function (text: string) {
      return { width: real.call(this, text).width - 3.5 * (text.split('1').length - 1) } as TextMetrics;
    };
  });
  await page.goto('/player/MIA/1628389?s=2026-27');
  await settle(page);
  const joins = page.locator('.bar-join');
  await expect(joins.filter({ hasText: /1.*1/ }).first()).toBeVisible();
  const spill = await joins.evaluateAll((els) => els.filter((e) => e.scrollWidth > e.clientWidth).map((e) => e.textContent));
  expect(spill).toEqual([]);
});
