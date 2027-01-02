// RK-71: the walk behind narrow.spec.ts (the public site) and private-narrow.spec.ts (the private one): each page is
// opened once and its window is then made every size in turn, as somebody dragging the window does.

import { expect, type Page } from '@playwright/test';
import { misfits } from './fit.ts';
import { settle } from './helpers.ts';

export type Size = [width: number, height: number];
export type NarrowPage = [name: string, address: string, ready: string, press?: string];

const S = 's=2026-27';
/** The pages both sites have. ATL @ POR has the longest name; 2025-26 has the reasons and the postseason. */
export const SHARED: NarrowPage[] = [
  ['Home', '/?date=2026-12-12&s=2026-27', '[data-testid=dv-side]'],
  ['a game', `/game/0022600348?t=ATL&${S}`, '[data-testid=gc-player-row]'],
  ['a game with overtime and reasons', '/game/0022500020?t=IND&s=2025-26', '[data-testid=gc-player-row]'],
  ['its 4th quarter', `/q4/0022600348?t=ATL&${S}`, '[data-testid=q4-row]'],
  ['a player', `/player/ATL/1629638?${S}`, '[data-testid=game-row]'],
  ['a player with two teams', '/player/LAC/201935?s=2025-26', '[data-testid=game-row]'],
  ['a team', `/team/ATL?${S}`, '[data-testid=averages-table]'],
  ['a team, a whole season', '/team/ORL?s=2025-26&w=season', '[data-testid=averages-table]'],
  ['a team, game by game', `/team/ATL?${S}`, '[data-testid=averages-table]', 'Game by game'],
  ['a team against another', '/team/ORL?s=2025-26&w=10&vs=BOS', '[data-testid=averages-table]'],
  ['Leaders', `/leaders?${S}&w=season`, '[data-testid=leaders-row]'],
  ['Leaders, 2nd half by usage', '/leaders?s=2025-26&w=season&part=h2&sort=usg', '[data-testid=leaders-row]'],
  ['Full Q4', '/fullq4?s=2025-26', '[data-testid=fq-row]'],
  ['rest and return', '/q4rest?s=2025-26', '[data-testid=rr-row]'],
  ['How to read this', '/help', '#help-usg'],
  ['a game not in the data', '/?game=0022609999', '[data-testid=header]'],
  ['a player nobody knows', '/player?name=Nobody%20Atall', '[data-testid=header]'],
];

/** On a phone (under 600 px) a wide table scrolls inside its own box with the name pinned (RK-4), as the charts do everywhere. */
/** The browser's scroll bar takes 16 px of a computer window's width; a phone's lies over the page. */
export const WITH_SCROLL_BAR = { ignoreDefaultArgs: ['--hide-scrollbars'] };

export async function walk(page: Page, [name, address, ready, press]: NarrowPage, sizes: Size[]) {
  await page.addInitScript((letters) => {
    const css = document.createElement('style');
    css.textContent = '@media (max-width: 599px) { ::-webkit-scrollbar { display: none; } }';
    // RK_LETTERS=0.04em: letters as wide as on GitHub's machine (its font is wider than Windows' own)
    css.textContent += letters ? `#root, #root * { letter-spacing: ${letters} !important; }` : '';
    document.addEventListener('DOMContentLoaded', () => document.head.append(css));
  }, process.env.RK_LETTERS ?? '');
  await page.setViewportSize({ width: sizes[0]![0], height: sizes[0]![1] });
  await page.goto(address);
  await expect(page.locator(ready).first(), name).toBeVisible();
  await settle(page);
  if (press) await page.getByRole('button', { name: press, exact: true }).click();
  await page.waitForLoadState('networkidle');
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    await expect.configure({ soft: true }).poll(() => misfits(page, width < 600 ? '.gc-box, .table-wrap' : '.gc-box'), { message: `${name} at ${width} x ${height}`, timeout: 4_000 }).toEqual([]);
  }
}

/** What opens over a page stays in the window too, at each size: every panel is opened, looked at and closed again. */
export async function panels(page: Page, sizes: Size[]) {
  const fits = (what: string, [w, h]: Size) => expect.configure({ soft: true }).poll(() => misfits(page, w < 600 ? '.gc-box, .table-wrap' : '.gc-box'), { message: `${what} at ${w} x ${h}`, timeout: 4_000 }).toEqual([]);
  await page.goto('/game/0022600348?t=ATL&s=2026-27');
  for (const size of sizes) {
    await page.setViewportSize({ width: size[0], height: size[1] });
    await settle(page);
    await page.getByTestId('readout-settings').click();
    await expect(page.getByTestId('readout-settings-panel')).toBeVisible();
    await fits('Settings', size);
    await page.keyboard.press('Escape');
    await page.getByTestId('team-picker-button').click();
    await expect(page.getByTestId('team-picker-panel')).toBeVisible();
    await fits('the team picker', size);
    await page.keyboard.press('Escape');
    await page.keyboard.press('/');
    await expect(page.getByTestId('player-search')).toBeVisible();
    await fits('Go anywhere', size);
    await page.keyboard.press('Escape');
    if (size[0] >= 1200) continue;
    // the games list is folded: it opens over the game, fits, and folds again once a game is picked
    await expect(page.getByTestId('game-list')).toHaveCount(0);
    await page.getByTestId('list-expand').click();
    await expect(page.getByTestId('list-row').first()).toBeVisible();
    await fits('the games list', size);
    const before = page.url();
    await page.locator('[data-testid=list-row]:not([aria-selected=true])').first().locator('.gl-date').click();
    await expect(page).not.toHaveURL(before);
    await expect(page.getByTestId('game-list')).toHaveCount(0);
  }
  // the roster of a player's page
  await page.goto('/player/MIA/1628389?s=2026-27');
  for (const size of sizes.filter(([w]) => w < 1200)) {
    await page.setViewportSize({ width: size[0], height: size[1] });
    await page.getByTestId('roster-toggle').click();
    await expect(page.getByTestId('roster-player').first()).toBeVisible();
    await fits('the roster', size);
    await page.getByTestId('roster-toggle').click();
  }
}

/** What never goes, at any size: the names, the minutes, the score, the bars wide enough to read. */
export async function neverGone(page: Page, sizes: Size[]) {
  for (const [address, row, parts, bars] of [
    ['/game/0022600348?t=ATL&s=2026-27', '[data-testid=gc-player-row]', ['.gc-name', '.gc-min'], '.gc-track'],
    ['/q4/0022600348?t=ATL&s=2026-27', '[data-testid=q4-row]', ['.q4-name', '.q4-min'], '.q4-track'],
    ['/player/MIA/1628389?s=2026-27', '[data-testid=game-row]', ['.pv-when', '[data-testid=pv-min]'], '.strip'],
  ] as const) {
    await page.goto(address);
    const first = page.locator(row).first();
    await expect(first).toBeVisible();
    await settle(page);
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      for (const p of parts) await expect(first.locator(p).first(), `${p} at ${width}`).toBeVisible();
      if (!address.startsWith('/player')) await expect(page.locator('.game-title').first(), `the score at ${width}`).toContainText('121');
      await expect.poll(async () => (await first.locator(bars).first().boundingBox())?.width ?? 0, { message: `the bars on ${address} at ${width}` }).toBeGreaterThanOrEqual(150);
    }
  }
}
