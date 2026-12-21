// RK-42: the team page's right column on a wide screen: "Last game" card and a player's "Last 5 games". Never at
// 1,280 px (nothing moves). Phone: e2e/phone-sidecolumn.spec.ts.

import { test, expect, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { CURRENT, index, settle, trackErrors } from './helpers.ts';

const TEAM = 'ORL';
const latest = index(CURRENT)
  .filter((e) => !e.id.startsWith('001') && (e.home === TEAM || e.away === TEAM))
  .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))[0]!;
const own = latest.home === TEAM ? latest.hs : latest.as;
const their = latest.home === TEAM ? latest.as : latest.hs;

/** Boxes of the chart's bars, labels and squares; none may overlap the column. */
const overlaps = (page: Page) =>
  page.evaluate(() => {
    const col = document.querySelector('[data-testid="side-column"]')!.getBoundingClientRect();
    let n = 0;
    for (const el of document.querySelectorAll('[data-testid="team-block"] .side-main *')) {
      const r = el.getBoundingClientRect();
      if (r.width && r.height && r.right > col.left && r.left < col.right && r.bottom > col.top && r.top < col.bottom) n++;
    }
    return n;
  });

test(`1,920 px: ${TEAM}'s last game, a player's last 5 games; hover, pin, Esc`, async ({ page }) => {
  const errors = trackErrors(page);
  mkdirSync('screenshots', { recursive: true });
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto(`/team/${TEAM}?s=${CURRENT}`);
  await settle(page);
  const col = page.getByTestId('side-column');
  await expect(col).toBeVisible();
  await expect(col.getByTestId('last-game')).toHaveAttribute('data-game', latest.id);
  await expect(col.getByTestId('last-game-score')).toContainText(`${own > their ? 'W' : 'L'} ${own}–${their}`);
  await expect(col.getByTestId('last-game-closers').locator('li')).toHaveCount(5);
  await expect(col.getByTestId('last-five-hint')).toHaveText('Point at a player to see his last 5 games.');

  const rows = page.getByTestId('team-block').first().locator('.side-main [data-testid="player-row"]');
  const [a, b] = [rows.nth(0), rows.nth(1)];
  const [idA, idB] = [await a.getAttribute('data-player'), await b.getAttribute('data-player')];
  const five = col.getByTestId('last-five');
  await a.hover({ position: { x: 600, y: 8 } });
  await expect(five).toHaveAttribute('data-player', idA!);
  await expect(col.getByTestId('last-five-row')).toHaveCount(5);
  await page.screenshot({ path: 'screenshots/rk42-side-column.png' });

  // Click pins him: pointing at another row changes nothing.
  await a.click({ position: { x: 600, y: 8 } });
  await expect(five).toHaveAttribute('data-pinned', 'true');
  await b.hover({ position: { x: 600, y: 8 } });
  await expect(five).toHaveAttribute('data-player', idA!);
  // Esc lets go: pointing at another row shows him.
  await page.keyboard.press('Escape');
  await expect(five).toHaveAttribute('data-pinned', 'false');
  await b.hover({ position: { x: 600, y: 8 } });
  await expect(five).toHaveAttribute('data-player', idB!);
  // Click pins, click again unpins.
  await b.click({ position: { x: 600, y: 8 } });
  await expect(five).toHaveAttribute('data-pinned', 'true');
  await b.click({ position: { x: 600, y: 8 } });
  await expect(five).toHaveAttribute('data-pinned', 'false');

  // Nothing of the chart, its squares or its hover text lies under the column, in all three views.
  for (const tab of ['Typical stints', 'Heat map', 'Game by game']) {
    await page.getByTestId('team-block').first().getByRole('button', { name: tab }).click();
    await expect(col).toBeVisible();
    expect(await overlaps(page), tab).toBe(0);
  }

  // A small row opens its game (pinned first: the box can lie below the window, and scrolling to it moves other rows
  // under the pointer).
  await b.click({ position: { x: 600, y: 8 } });
  await expect(five).toHaveAttribute('data-player', idB!);
  await expect(five).toHaveAttribute('data-pinned', 'true');
  const first = col.getByTestId('last-five-row').first();
  const game = await first.getAttribute('data-game');
  await first.locator('.track').click({ position: { x: 2, y: 2 } });
  await expect(page).toHaveURL(new RegExp(`/game/${game}`));
  expect(errors).toEqual([]);
});

test('1,280 px: no right column', async ({ page }) => {
  await page.goto(`/team/${TEAM}?s=${CURRENT}`);
  await settle(page);
  await expect(page.getByTestId('team-block').first().getByTestId('game-square').first()).toBeVisible();
  await expect(page.getByTestId('side-column')).toHaveCount(0);
  await expect(page.locator('.side-wrap')).toHaveCount(0);
});
