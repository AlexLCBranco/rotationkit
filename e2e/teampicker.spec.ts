// RK-22: one team picker (a button that opens all 30 teams by division) on Games, Averages and Leaders.

import { expect, test, type Page } from '@playwright/test';
import { pickTeam, settle, trackErrors } from './helpers.ts';

const path = (page: Page) => new URL(page.url()).pathname + new URL(page.url()).search;

/** [page, address, picker id, where picking BOS lands (the same address a chip click gave before RK-22)] */
const PAGES: [string, string, string, RegExp][] = [
  ['Games', '/game/0022500020?t=IND&s=2025-26', 'team-picker', /^\/game\/\d{10}\?s=2025-26&t=BOS$/],
  ['Averages', '/team/ORL?s=2025-26', 'team-picker', /^\/team\/BOS\?s=2025-26$/],
  ['Averages versus', '/team/ORL?s=2025-26', 'vs-picker', /^\/team\/ORL\?s=2025-26&vs=BOS$/],
  ['Leaders', '/leaders?s=2025-26', 'leaders-team', /lt=BOS/],
];

/** Nothing in the page rows scrolls sideways (the old team strip did). */
async function noScrollingStrip(page: Page) {
  const scrollers = await page.getByTestId('page-rows').evaluate((root) =>
    [root, ...root.querySelectorAll('*')].filter((el) => el.scrollWidth > el.clientWidth + 1 && ['auto', 'scroll'].includes(getComputedStyle(el).overflowX)).length,
  );
  expect(scrollers).toBe(0);
}

for (const [name, url, id, lands] of PAGES) {
  test(`${name}: one team button; its panel shows 30 teams in 6 division blocks; picking BOS goes where the chip went`, async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto(url);
    await settle(page);
    await noScrollingStrip(page);
    await expect(page.locator('.rk-chips-strip')).toHaveCount(0);
    await expect(page.locator('select')).toHaveCount(0);
    await page.getByTestId(`${id}-button`).click();
    const panel = page.getByTestId(`${id}-panel`);
    await expect(panel.locator('.tpk-team')).toHaveCount(30);
    await expect(panel.getByTestId('tpk-division')).toHaveCount(6);
    await expect(panel.getByTestId('tpk-conf')).toHaveText([/^East/, /^West/]);
    // East and West side by side, nothing scrolls inside the panel at 1280 px, all of it inside the window
    const [east, west] = await panel.getByTestId('tpk-conf').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON() as DOMRect));
    expect(Math.abs(east!.y - west!.y)).toBeLessThan(2);
    expect(west!.x).toBeGreaterThan(east!.x + east!.width - 1);
    const fit = await panel.evaluate((el) => ({ sh: el.scrollHeight, ch: el.clientHeight, sw: el.scrollWidth, cw: el.clientWidth, r: el.getBoundingClientRect().toJSON() as DOMRect }));
    expect(fit.sh).toBeLessThanOrEqual(fit.ch);
    expect(fit.sw).toBeLessThanOrEqual(fit.cw);
    expect(fit.r.x).toBeGreaterThanOrEqual(0);
    expect(fit.r.x + fit.r.width).toBeLessThanOrEqual(1280);
    expect(fit.r.y + fit.r.height).toBeLessThanOrEqual(900);
    await page.keyboard.press('Escape');
    await expect(panel).toHaveCount(0);
    await pickTeam(page, id, 'BOS');
    await expect.poll(() => path(page)).toMatch(lands);
    await expect(page.getByTestId(id)).toHaveAttribute('data-team', 'BOS');
    await expect(page.getByTestId(`${id}-button`)).toContainText('Boston Celtics');
    expect(errors).toEqual([]);
  });
}

test('typing narrows the teams, Enter picks the first, Esc and a click outside close, arrows move', async ({ page }) => {
  await page.goto('/team/ORL?s=2025-26');
  await settle(page);
  const btn = page.getByTestId('team-picker-button');
  const panel = page.getByTestId('team-picker-panel');
  await expect(btn).toContainText('Orlando Magic');
  // the chosen team is highlighted
  await btn.click();
  await expect(panel.locator('[aria-pressed=true]')).toHaveAttribute('data-value', 'ORL');
  await expect(page.getByTestId('team-picker-search')).toBeFocused();
  // "celtics" narrows to Boston; "bos" + Enter picks it
  await page.keyboard.type('celtics');
  await expect(panel.locator('.tpk-team')).toHaveCount(1);
  await expect(panel.locator('.tpk-team')).toHaveAttribute('data-value', 'BOS');
  await page.getByTestId('team-picker-search').fill('');
  await page.keyboard.type('bos');
  await expect(panel.locator('.tpk-team').first()).toHaveAttribute('data-value', 'BOS');
  await page.keyboard.press('Enter');
  await expect(panel).toHaveCount(0);
  await expect(page).toHaveURL(/\/team\/BOS\?s=2025-26$/);
  // Esc closes and keeps the team
  await btn.click();
  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
  await expect(btn).toBeFocused();
  // a click outside closes
  await btn.click();
  await expect(panel).toBeVisible();
  // (an empty spot: the page's left margin; RK-37 put the games squares near the right side of a 1,280 px window)
  await page.mouse.click(4, 880);
  await expect(panel).toHaveCount(0);
  // arrows: from the search box Down goes to the chosen team, Down again to the next one, Enter picks it
  await btn.click();
  await page.keyboard.press('ArrowDown');
  await expect(panel.locator('[data-value=BOS]')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(panel.locator('[data-value=BKN]')).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  await expect(page.getByTestId('team-picker-search')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/team\/BKN\?s=2025-26$/);
});

test('Averages: TEAM and VERSUS on one line at 1280 px, "vs" between; the VERSUS panel has "No matchup" on top; Leaders says "All teams"', async ({ page }) => {
  await page.goto('/team/ATL?s=2026-27');
  await settle(page);
  const a = (await page.getByTestId('team-picker-button').boundingBox())!;
  const b = (await page.getByTestId('vs-picker-button').boundingBox())!;
  expect(Math.abs(a.y + a.height / 2 - (b.y + b.height / 2))).toBeLessThan(2);
  const vs = (await page.locator('.tpk-vs').boundingBox())!;
  expect(vs.x).toBeGreaterThan(a.x + a.width - 1);
  expect(vs.x + vs.width).toBeLessThan(b.x + 1);
  await expect(page.getByTestId('team-picker-button')).toContainText('Atlanta Hawks');
  await expect(page.getByTestId('vs-picker-button')).toContainText('No matchup');
  await page.getByTestId('vs-picker-button').click();
  const panel = page.getByTestId('vs-picker-panel');
  const first = panel.locator('button[data-value]').first();
  await expect(first).toHaveText('No matchup');
  await expect(first).toHaveAttribute('aria-pressed', 'true');
  await expect(panel.locator('[data-value=ATL]')).toBeDisabled();
  await page.keyboard.press('Escape');
  await page.goto('/leaders?s=2025-26');
  await settle(page);
  await expect(page.getByTestId('leaders-team-button')).toContainText('All teams');
});
