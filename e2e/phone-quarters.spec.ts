// RK-72 on a phone: the quarters are separate blocks, each under its quarter's name, on every chart that draws a whole game.

import { test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { noSidewaysScroll, settle } from './helpers.ts';
import { blocksUnderNames, CHARTS } from './quarters.ts';

for (const [name, address, names, rows, button] of CHARTS)
  test(`${name}: each block is under its quarter's name; the halftime gap is wider`, async ({ page }) => {
    mkdirSync('screenshots', { recursive: true });
    await page.goto(address);
    await settle(page);
    if (button) await page.getByRole('button', { name: button }).click();
    await blocksUnderNames(page, names, rows);
    await noSidewaysScroll(page, name);
    await page.screenshot({ path: `screenshots/phone-rk72-${name}.png` });
  });
