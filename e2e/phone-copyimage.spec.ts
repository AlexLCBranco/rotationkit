// RK-36 on a phone (Pixel 7, its browser can copy pictures): the copy buttons are there, they move nothing (the
// chart rows and the day cards sit exactly where they sit with the buttons taken out), and no sideways page scroll.

import { test, expect, type Page } from '@playwright/test';
import { noSidewaysScroll, settle } from './helpers.ts';

const boxes = (page: Page, sel: string) => page.locator(sel).evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round); }));

for (const [where, url, buttons, rows] of [
  ['game chart', '/game/0022500020?t=IND&s=2025-26', '[data-testid=copy-game], [data-testid=copy-team]', '[data-testid=gc-player-row], .gc-team-title'],
  ['day cards', '/?date=2025-11-10&s=2025-26', '[data-testid=copy-card]', '[data-testid=dv-game], [data-testid=dv-game] header > *'],
] as const) {
  test(`phone: ${where}: copy buttons shown, no layout shift, no sideways scroll`, async ({ page }) => {
    await page.goto(url);
    await settle(page);
    expect(await page.locator(buttons).count()).toBeGreaterThan(0);
    // the day cards grow when their game files arrive: measure after that
    await expect(page.locator('.dv-wait')).toHaveCount(0);
    const before = await boxes(page, rows);
    await page.locator(buttons).evaluateAll((els) => els.forEach((e) => e.remove()));
    expect(await boxes(page, rows)).toEqual(before);
    await noSidewaysScroll(page, where);
  });
}
