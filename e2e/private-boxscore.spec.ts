// RK-41 (desktop, private build): the "Box score ↗" button on a game page and in every games list; the dates and rows
// keep opening the rotation page here. The public build has none (e2e/sites.spec.ts).

import { nothingMissing } from './notLoadedData.ts';
import { test, expect } from '@playwright/test';
import { settle } from './helpers.ts';
import { checkButton, checkPlayerRows, expectedUrl, GAME, GAME_URL, PLAYER } from './boxscoreHelpers.ts';

test('a game page: "Box score ↗" next to the calendarkit icon, the game\'s ET date in the address', async ({ page }) => {
  await page.goto(GAME);
  await settle(page);
  const b = page.locator('h1').getByTestId('box-score');
  await checkButton(b, GAME_URL);
  await expect(b).toHaveText('Box score ↗');
  await expect(b).toBeVisible();
  // in the score line's links, beside the calendarkit icon
  await expect(page.locator('.game-links').getByTestId('link-calendarkit')).toHaveCount(1);
  await expect(page.locator('.game-links').getByTestId('box-score')).toHaveCount(1);
});

test('the team\'s games list: every played row has the button; clicking it does not change the game shown', async ({ page, context }) => {
  await context.route(/hoopsjunkie\.io/, (r) => r.fulfill({ contentType: 'text/html', body: '<title>stub</title>' }));
  await page.goto(GAME);
  await settle(page);
  const rows = page.getByTestId('list-row');
  await expect(rows.first()).toBeVisible();
  const n = await rows.count();
  await expect(page.getByTestId('list-row').getByTestId('box-score')).toHaveCount(n);
  const second = rows.nth(1);
  const id = (await second.getAttribute('data-id'))!;
  await checkButton(second.getByTestId('box-score'), expectedUrl(id));
  await expect(page.getByTestId('upcoming-row').getByTestId('box-score')).toHaveCount(0); // not played yet: none
  const [popup] = await Promise.all([context.waitForEvent('page'), second.getByTestId('box-score').click()]);
  await popup.waitForURL(/hoopsjunkie\.io/);
  await expect(page).toHaveURL(/\/game\/0022600092/); // the row's own click did not run
  await popup.close();
});

test('a player\'s Game by game list: the button on each row; the date still opens the game here', async ({ page }) => {
  await page.goto(PLAYER);
  await settle(page);
  await checkPlayerRows(page);
});

test('Home\'s game cards, the closers and rest-and-return lists, and the schedule pop-up have the button', async ({ page }) => {
  await nothingMissing(page);
  await page.goto('/');
  await settle(page);
  const cards = page.locator('[data-testid=dv-game][data-finished="1"]');
  await expect(cards.first()).toBeVisible();
  const card = cards.first();
  await checkButton(card.getByTestId('box-score'), expectedUrl((await card.getAttribute('data-game'))!));
  await expect(page.locator('[data-testid=dv-game][data-finished="0"]').getByTestId('box-score')).toHaveCount(0);

  await page.goto('/q4rest?s=2025-26');
  await settle(page);
  const rr = page.getByTestId('rr-game').first();
  await expect(rr).toBeVisible();
  await checkButton(rr.getByTestId('box-score'), expectedUrl((await rr.getAttribute('data-game'))!));

  await page.goto('/team/ORL?s=2025-26');
  await settle(page);
  const cl = page.getByTestId('closers-game').first();
  await expect(cl).toBeVisible();
  await checkButton(cl.getByTestId('box-score'), expectedUrl((await cl.getAttribute('data-game'))!));

  await page.goto(GAME);
  await settle(page);
  const chip = page.locator('[data-stretch]:visible').first(); // (at 1280 px the games list hides this column, RK-71)
  if (await chip.count()) {
    await chip.hover();
    const pop = page.getByTestId('tif-pop');
    await expect(pop).toBeVisible();
    const played = await pop.locator('a[data-testid=tip-game]').count();
    await expect(pop.getByTestId('box-score')).toHaveCount(played);
  }
});
