// RK-58 (private build): the watchlist on a computer.

import { test, expect } from '@playwright/test';
import { CURRENT, noSidewaysScroll, settle } from './helpers.ts';
import { HIM, lastGames, PAGE, starRoundTrip, withStars } from './mine.ts';
import { nothingMissing } from './notLoadedData.ts';

test('a star on his page puts him on Home and in the switch of Leaders; the file brings him back', async ({ page }) => starRoundTrip(page, 'rk58'));

test('Home: newest game first, a missed game says why, one request however many stars', async ({ page }) => {
  await nothingMissing(page);
  const all = await lastGames(page);
  const out = all.find((x) => x.out)!;
  const some = [...new Map(all.map((x) => [x.team, x])).values()].slice(0, 12);
  const ids = [...new Set([out.id, ...some.map((x) => x.id)])];
  await withStars(page, ids);
  const asked: string[] = [];
  page.on('request', (r) => r.url().includes('/data/') && asked.push(new URL(r.url()).pathname));
  await page.goto('/');
  await settle(page);
  const rows = page.getByTestId('my-player');
  await expect(rows).toHaveCount(ids.length);
  const dates = await rows.evaluateAll((els) => els.map((e) => Number(e.getAttribute('data-player')))).then((l) => l.map((id) => all.find((x) => x.id === id)!.date));
  expect(dates).toEqual([...dates].sort().reverse());
  await expect(page.locator(`[data-testid=my-player][data-player="${out.id}"]`).getByTestId('my-player-out')).toContainText(out.out!.tag);
  expect(asked.filter((p) => p.endsWith('/last.json'))).toHaveLength(1);
  expect(asked.filter((p) => p.includes('/teams/'))).toEqual([]);
  // over "Latest games"
  expect((await page.getByTestId('my-players').boundingBox())!.y).toBeLessThan((await page.getByTestId('home-games-title').boundingBox())!.y);
  await noSidewaysScroll(page, 'Home');
  await rows.first().scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'screenshots/rk58-home-many.png' });
  await rows.first().getByTestId('my-player-game').click();
  await expect(page).toHaveURL(/\/player\/[A-Z]{3}\/\d+/);
});

test('roster lines (on hover) and search results have a star; an empty search lists the starred first', async ({ page }) => {
  await page.goto(PAGE);
  await settle(page);
  const mate = page.locator(`[data-testid=roster-player]:not([data-player="${HIM}"])`).first();
  const star = mate.getByTestId('star');
  await page.mouse.move(700, 400);
  await expect(star).toHaveCSS('opacity', '0');
  await mate.hover();
  await expect(star).toHaveCSS('opacity', '1');
  await star.click();
  await page.mouse.move(700, 400);
  await expect(star).toHaveCSS('opacity', '1'); // a given star stays in view
  const id = await mate.getAttribute('data-player');
  await page.getByTestId('go-anywhere').click();
  const hits = page.getByTestId('search-result');
  await expect(hits.first()).toHaveAttribute('data-player', id!);
  await expect(hits.nth(1)).toHaveAttribute('data-player', String(HIM)); // then the last opened
  await expect(page.locator('.psearch-head')).toHaveText(['My players', 'Recently opened']);
  await page.getByTestId('search-input').fill('lebron');
  await hits.first().waitFor();
  await page.getByTestId('player-search').getByTestId('star').first().click();
  await expect(page.getByTestId('player-search')).toBeVisible();
  await page.getByTestId('search-input').fill('');
  await expect(hits.first()).toHaveAttribute('data-player', '2544');
});

test('the longest name of the league keeps its roster line with letters 6% wider (GitHub\'s font), a star and a note', async ({ page }) => {
  await withStars(page, [1628983]);
  await page.addInitScript(() => localStorage.setItem('rk.notes', JSON.stringify({ 1628983: [{ id: 1, text: 'x', day: '2026-12-27' }] })));
  await page.goto(`/player/OKC/1628983?s=${CURRENT}`);
  await settle(page);
  await page.addStyleTag({ content: '.pl-roster-list { letter-spacing: 0.4px; }' });
  const him = page.locator('[data-testid=roster-player][data-player="1628983"]');
  const over = () => page.getByTestId('roster-player').evaluateAll((els) => els.filter((e) => e.scrollWidth > e.clientWidth || e.querySelector('a')!.scrollWidth > e.querySelector('a')!.clientWidth).map((e) => e.textContent));
  expect(await over()).toEqual([]);
  const [star, name] = [(await him.getByTestId('star').boundingBox())!, (await him.getByTestId('player-link').boundingBox())!];
  expect(star.x + star.width).toBeLessThanOrEqual(name.x + 2);
  await him.scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'screenshots/rk58-roster.png', clip: { x: 0, y: 90, width: 420, height: 800 } });
  // without the note: one line, as before the stars
  await page.evaluate(() => localStorage.setItem('rk.notes', '{}'));
  await page.evaluate(() => dispatchEvent(new StorageEvent('storage', { key: 'rk.notes' })));
  await expect(him.getByTestId('note-dot')).toHaveCount(0);
  expect(await over()).toEqual([]);
  expect((await him.boundingBox())!.height).toBeLessThan(26);
});

test('"My players" on every view of Leaders', async ({ page }) => {
  await nothingMissing(page);
  const all = await lastGames(page);
  const day = all.map((x) => x.date).sort().at(-1)!;
  const night = all.filter((x) => x.date === day && x.q4?.length).slice(0, 3).map((x) => x.id);
  await withStars(page, night);
  await page.goto('/leaders?mine=1');
  await settle(page);
  await expect(page.getByTestId('night-row').first()).toBeVisible();
  expect((await page.getByTestId('night-row').evaluateAll((r) => r.map((e) => Number(e.getAttribute('data-player'))))).sort()).toEqual([...night].sort());
  for (const [how, row] of [['fullq4', 'fq-row'], ['q4rest', 'rr-row']] as const) {
    await page.getByTestId(`how-${how}`).click();
    await expect(page.getByTestId('mine-switch')).toBeChecked();
    await settle(page);
    await expect(page.locator(`[data-testid=${row}], [data-testid=mine-empty]`).first()).toBeVisible();
    for (const p of await page.getByTestId(row).evaluateAll((r) => r.map((e) => Number(e.getAttribute('data-player'))))) expect(night).toContain(p);
    const n = await page.getByTestId(row).count();
    await page.getByTestId('mine-switch').uncheck();
    await expect.poll(() => page.getByTestId(row).count()).toBeGreaterThan(n);
    await page.getByTestId('mine-switch').check();
  }
  await page.evaluate(() => localStorage.setItem('rk.watch', '[]'));
  await page.goto(`/leaders?s=${CURRENT}&w=season&mine=1`);
  await expect(page.getByTestId('mine-empty')).toBeVisible();
});
