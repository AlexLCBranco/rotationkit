// RK-19 (desktop): in the busy-stretch pop-up, a game already played is green when the team whose list it is won and
// red when it lost; a game not played yet keeps today's colour; tonight keeps its yellow ring; a played square still
// opens that game. Stretches are found in the committed data (2025-26 is complete: a stretch with a win and a loss;
// 2026-27 grows daily: a stretch with a game still to come, when the season has one).

import { test, expect, type Page } from '@playwright/test';
import { findStretch, isGreen, isPurple, isRed, rgb, type Found } from './stretchData.ts';

const bg = (page: Page, id: string) => page.locator(`[data-testid=tif-pop] [data-testid=tip-game][data-id="${id}"]`).evaluate((e) => getComputedStyle(e).backgroundColor).then(rgb);

async function openPop(page: Page, f: Found, season: string) {
  await page.goto(`/game/${f.from}?t=${f.team}&s=${season}`);
  const chip = page.locator(`[data-testid=list-row][data-id="${f.from}"] [data-testid=tag-3in4]`);
  await chip.hover();
  const pop = page.getByTestId('tif-pop');
  await expect(pop).toBeVisible();
  // the scores arrive with the season's index
  await expect(pop.locator('[data-result]')).toHaveCount(f.result.size);
  return pop;
}

test('a stretch with a win and a loss: green and red squares; tonight keeps its yellow ring; a square opens its game', async ({ page }) => {
  const f = findStretch('2025-26', (r) => r.includes('win') && r.includes('loss'));
  expect(f, 'a 2025-26 stretch with a win and a loss').not.toBeNull();
  const pop = await openPop(page, f!, '2025-26');
  for (const [id, res] of f!.result) {
    await expect(pop.locator(`[data-testid=tip-game][data-id="${id}"]`)).toHaveAttribute('data-result', res);
    const c = await bg(page, id);
    expect(res === 'win' ? isGreen(c) : isRed(c), `${id} ${res}: ${c}`).toBe(true);
    await expect(pop.locator(`[data-testid=tip-game][data-id="${id}"]`)).toHaveAttribute('title', new RegExp(`\\. ${res === 'win' ? 'Won' : 'Lost'} \\d+–\\d+\\. Open this game's rotations$`));
  }
  const tonight = pop.locator('[data-kind=tonight] .tif-sq');
  expect(await tonight.evaluate((e) => getComputedStyle(e).outlineColor)).toBe('rgb(245, 224, 66)');
  // A square still opens that game's rotations (this team first).
  const other = [...f!.result.keys()].find((id) => id !== f!.from)!;
  await pop.locator(`[data-testid=tip-game][data-id="${other}"]`).click();
  await expect(page).toHaveURL(new RegExp(`/game/${other}\\?(.*&)?t=${f!.team}(&|$)`));
});

test('a stretch with a game still to come: that square keeps today\'s colour, played ones are green or red', async ({ page }) => {
  const f = findStretch('2026-27', (r) => r.includes(undefined) && r.some((x) => x !== undefined));
  test.skip(!f, 'no 2026-27 stretch with a game still to come in the committed data');
  const pop = await openPop(page, f!, '2026-27');
  for (const g of f!.m.games) {
    const res = f!.result.get(g.id);
    const c = await bg(page, g.id);
    if (res) expect(res === 'win' ? isGreen(c) : isRed(c), `${g.id} ${res}: ${c}`).toBe(true);
    else {
      expect(isPurple(c), `${g.id} to come: ${c}`).toBe(true);
      await expect(pop.locator(`[data-testid=tip-game][data-id="${g.id}"]`)).not.toHaveAttribute('data-result', /./);
    }
  }
});
