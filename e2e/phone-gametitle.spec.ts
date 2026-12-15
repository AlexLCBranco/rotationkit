// RK-27 on a phone: the game's title line is tidy — the date line never starts with "·", both logos the same size.

import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

const index = (s: string) => JSON.parse(readFileSync(`data/${s}/index.json`, 'utf8')) as { id: string; date: string; home: string; away: string }[];

/** Logos answered with pictures of any shape (a wide wordmark, a tall one): the box must not care. */
async function oddLogos(page: Page) {
  let n = 0;
  await page.route('https://cdn.nba.com/logos/**', (r) => {
    const [w, h] = [[300, 60], [60, 300], [400, 400]][n++ % 3]!;
    return r.fulfill({ contentType: 'image/svg+xml', body: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="#888"/></svg>` });
  });
}

const titleCheck = (page: Page) =>
  page.locator('.game-title').evaluate((h) => {
    const logos = [...h.querySelectorAll('.team-cell-logo')].map((e) => e.getBoundingClientRect());
    const date = h.querySelector<HTMLElement>('[data-testid=game-title-date]')!;
    const first = h.firstElementChild!.getBoundingClientRect();
    const wrapped = date.getBoundingClientRect().top >= first.bottom - 1;
    return { logos: logos.map((r) => [Math.round(r.width), Math.round(r.height)]), wrapped, dateText: date.innerText.trim() };
  });

test('phone: ATL @ POR, Dec 12, 2026: the date line starts with the date, not "·"; both logos the same square', async ({ page }) => {
  await oddLogos(page);
  await page.goto('/game/0022600348?t=ATL&s=2026-27');
  await expect(page.locator('.game-title')).toBeVisible();
  const r = await titleCheck(page);
  expect(r.wrapped).toBe(true);
  expect(r.dateText.startsWith('·')).toBe(false);
  expect(r.dateText).toMatch(/^Dec 12, 2026/);
  expect(r.logos).toEqual([
    [18, 18],
    [18, 18],
  ]);
  await page.locator('.game-head').screenshot({ path: 'screenshots/phone-game-title.png' });
});

test('phone: every team\'s latest game has two title logos of the same size and no "·" opening a line', async ({ page }) => {
  test.setTimeout(180_000);
  await oddLogos(page);
  const ix = index('2026-27');
  const latest = new Map<string, string>();
  for (const e of ix) for (const t of [e.home, e.away]) latest.set(t, e.id);
  expect(latest.size).toBe(30);
  for (const [t, id] of latest) {
    await page.goto(`/game/${id}?t=${t}&s=2026-27`);
    await expect(page.locator('.game-title')).toBeVisible();
    const r = await titleCheck(page);
    expect(r.logos, `${t} ${id}`).toHaveLength(2);
    expect(r.logos[0], `${t} ${id}`).toEqual(r.logos[1]);
    expect(r.logos[0]![0], `${t} ${id}`).toBe(r.logos[0]![1]);
    if (r.wrapped) expect(r.dateText.startsWith('·'), `${t} ${id}`).toBe(false);
  }
});
