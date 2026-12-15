// RK-22 on a phone: the team panel fills the screen, one conference under the other, nothing scrolls sideways.

import { expect, test, type Page } from '@playwright/test';
import { noSidewaysScroll, pickTeam, settle, trackErrors } from './helpers.ts';

const path = (page: Page) => new URL(page.url()).pathname + new URL(page.url()).search;

const PAGES: [string, string, string, RegExp][] = [
  ['games', '/game/0022500020?t=IND&s=2025-26', 'team-picker', /^\/game\/\d{10}\?s=2025-26&t=BOS$/],
  ['averages', '/team/ORL?s=2025-26', 'team-picker', /^\/team\/BOS\?s=2025-26$/],
  ['averages-vs', '/team/ORL?s=2025-26', 'vs-picker', /^\/team\/ORL\?s=2025-26&vs=BOS$/],
  ['leaders', '/leaders?s=2025-26', 'leaders-team', /lt=BOS/],
];

for (const [name, url, id, lands] of PAGES) {
  test(`phone ${name}: the team panel fills the screen with 30 teams, no sideways scroll; tapping BOS picks it`, async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto(url);
    await settle(page);
    await expect(page.locator('.rk-chips-strip')).toHaveCount(0);
    await noSidewaysScroll(page, name);
    await page.getByTestId(`${id}-button`).tap();
    const panel = page.getByTestId(`${id}-panel`);
    await expect(panel.locator('.tpk-team')).toHaveCount(30);
    await expect(panel.getByTestId('tpk-division')).toHaveCount(6);
    const r = (await panel.boundingBox())!;
    expect(r.x).toBe(0);
    expect(r.y).toBe(0);
    expect(r.width).toBe(390);
    expect(r.height).toBeGreaterThanOrEqual(844 - 1);
    // one conference under the other
    const [east, west] = await panel.getByTestId('tpk-conf').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON() as DOMRect));
    expect(west!.y).toBeGreaterThanOrEqual(east!.y + east!.height - 1);
    expect(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await noSidewaysScroll(page, `${name} with the panel open`);
    await page.screenshot({ path: `screenshots/phone-teampicker-${name}.png` });
    await page.getByTestId(`${id}-close`).tap();
    await expect(panel).toHaveCount(0);
    await pickTeam(page, id, 'BOS', true);
    await expect.poll(() => path(page)).toMatch(lands);
    await noSidewaysScroll(page, `${name} after the pick`);
    expect(errors).toEqual([]);
  });
}
