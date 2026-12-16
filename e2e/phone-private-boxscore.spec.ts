// RK-41 on the phone (private build): the same buttons; in lists only the "↗" shows so rows stay one line, and a long
// press shows the tooltip. The public build has none (e2e/phone-sites.spec.ts, e2e/sites.spec.ts).

import { test, expect } from '@playwright/test';
import { noSidewaysScroll, settle } from './helpers.ts';
import { checkButton, checkPlayerRows, GAME, GAME_URL, PLAYER, TIP } from './boxscoreHelpers.ts';

test('phone: a game page has "Box score ↗"; no sideways scroll', async ({ page }) => {
  await page.goto(GAME);
  await settle(page);
  const b = page.locator('h1').getByTestId('box-score');
  await checkButton(page, b, GAME_URL);
  await expect(b).toBeVisible();
  await noSidewaysScroll(page, 'game page');
  await page.screenshot({ path: 'screenshots/phone-private-boxscore-game.png' });
});

test('phone: a player\'s games list shows "↗" alone, rows stay one line, long press shows the tooltip; the date opens the game', async ({ page }) => {
  await page.goto(PLAYER);
  await settle(page);
  const row = page.getByTestId('game-row').first();
  const b = row.getByTestId('box-score');
  await expect(b).toBeVisible();
  await expect(b.locator('.bs-label')).toBeHidden();
  expect((await b.innerText()).trim()).toBe('↗');
  // one line: the button sits on the same line as the date
  const [d, bb] = [await row.locator('.pv-when a.link').boundingBox(), await b.boundingBox()];
  expect(Math.abs(d!.y + d!.height / 2 - (bb!.y + bb!.height / 2))).toBeLessThan(8);
  await noSidewaysScroll(page, 'player page');
  await page.screenshot({ path: 'screenshots/phone-private-boxscore-player.png' });
  // a long press (the phone's context menu event) shows the tooltip instead of the menu
  await b.dispatchEvent('contextmenu', { pointerType: 'touch', bubbles: true, cancelable: true });
  await expect(page.getByTestId('tap-tip')).toHaveText(TIP);
  await page.mouse.click(5, 5);
  await checkPlayerRows(page);
});
