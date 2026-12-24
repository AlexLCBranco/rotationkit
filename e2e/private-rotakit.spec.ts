// RK-48 (private build): the whiteboard's widgets on a page that loads them the way the whiteboard does (kitHost.ts).

import { test, expect, type Locator, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { WHITEBOARD_ORIGIN } from '../src/rotakit/api.ts';
import { CURRENT, expectNoCutText, settle } from './helpers.ts';
import { KIT_SITE, openKitPage } from './kitHost.ts';
import { CLE, LINE, NOTE, lastGame, oneGameBehind, player } from './notLoadedData.ts';

const GAME = '0022600092'; // POR
const PLAYER = 1631094; // Paolo Banchero
const SEASON = '2025-26';

test.beforeAll(() => void mkdirSync('screenshots', { recursive: true }));
test.beforeEach(({ page }) => page.setViewportSize({ width: 1500, height: 1000 }));

const ready = (page: Page, kind: string) => expect(page.getByTestId(`rotakit-${kind}`)).toHaveAttribute('data-state', 'ready', { timeout: 20_000 });

/** Every element of a block: what it is, where it lies in the block, and how it looks. The site's copy buttons are left out (the widgets have none). */
const looks = (block: Locator) =>
  block.evaluate((root) => {
    const o = root.getBoundingClientRect();
    return [root, ...root.querySelectorAll('*')]
      .filter((e) => !e.closest('.copy-corner, .copy-team, .copy-inline') && !e.closest('img, .headshot, .logo, .team-cell-logo'))
      .map((e) => {
        const r = e.getBoundingClientRect();
        const s = getComputedStyle(e);
        const own = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('');
        return {
          what: `${e.tagName}.${e.getAttribute('class') ?? ''} ${own}`,
          // (an element with no box of its own has no place either)
          box: (r.width || r.height ? [r.left - o.left, r.top - o.top, r.width, r.height] : [0, 0, 0, 0]).map((n) => Math.round(n)),
          style: [s.color, s.backgroundColor, s.fontSize, s.fontWeight, s.fontFamily, s.lineHeight, s.textTransform, s.textDecorationLine, s.letterSpacing, s.borderTopWidth, s.borderTopColor, s.borderRadius, s.opacity, s.cursor, s.fill, s.display].join(' | '),
        };
      });
  });

/** Same elements, same looks, each within 1 px of its place. */
function expectSame(kit: Awaited<ReturnType<typeof looks>>, site: Awaited<ReturnType<typeof looks>>) {
  expect(site.length).toBeGreaterThan(10);
  expect(kit.map((e) => e.what)).toEqual(site.map((e) => e.what));
  const off = kit.flatMap((e, i) => (e.style === site[i]!.style && e.box.every((n, j) => Math.abs(n - site[i]!.box[j]!) <= 1) ? [] : [[e.what, e.box, site[i]!.box, ...e.style.split(' | ').flatMap((v, k) => (v === site[i]!.style.split(' | ')[k] ? [] : [v + ' ≠ ' + site[i]!.style.split(' | ')[k]]))].join(' ; ')]));
  expect(off.slice(0, 5)).toEqual([]);
}

for (const [name, url, block, kind, show] of [
  ["a player's bars", `/player/ORL/${PLAYER}?s=${SEASON}&w=10`, 'player-grid', 'player-bars', `show('PlayerBars', { player: ${PLAYER}, range: 10, season: '${SEASON}', width: W })`],
  ["a player's first change", `/player/ORL/${PLAYER}?s=${SEASON}&w=10`, 'sit-line', 'first-change', `show('FirstChange', { player: ${PLAYER}, range: 10, season: '${SEASON}', width: W })`],
  ['one game', `/game/${GAME}?t=POR`, 'game-chart', 'game-chart', `show('GameChart', { game: '${GAME}', team: 'POR', width: W })`],
] as const)
  test(`${name}: drawn as on the site, whatever the whiteboard's own styles are`, async ({ page }) => {
    await page.goto(url);
    await settle(page);
    const site = page.getByTestId(block);
    await expect(site).toBeVisible();
    const width = await site.evaluate((e) => e.getBoundingClientRect().width);
    const want = await looks(site);
    await openKitPage(page, show.replace('W }', `${width + 32} }`));
    await ready(page, kind);
    const mine = page.getByTestId(block);
    await expect.poll(async () => (await looks(mine)).length).toBe(want.length);
    expectSame(await looks(mine), want);
    // and nothing of the widget's styles reaches the whiteboard
    await expect(page.locator('#mine')).toHaveCSS('color', 'rgb(255, 0, 0)');
    await expect(page.locator('#mine')).toHaveCSS('font-size', '22px');
  });

test('the three widgets, each with its hover readout, at full size', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await openKitPage(page, `show('PlayerBars', { player: ${PLAYER}, range: 5, season: '${SEASON}' }); show('GameChart', { game: '${GAME}' }); show('FirstChange', { team: 'ORL', range: 'season' });`);
  for (const k of ['player-bars', 'game-chart', 'first-change']) await ready(page, k);
  const bars = page.getByTestId('rotakit-player-bars');
  await expect(bars.getByTestId('player-avg-top')).toContainText('Average');
  await bars.getByTestId('pl-stint').first().hover();
  await expect(bars.getByTestId('readout')).toContainText(/→/);
  const game = page.getByTestId('rotakit-game-chart');
  await game.getByTestId('stint').first().hover();
  await expect(page.getByTestId('chart-tip').getByTestId('readout-lineup')).toHaveCount(2);
  await page.screenshot({ path: 'screenshots/rk48-game-hover.png' });
  const team = page.getByTestId('rotakit-first-change');
  const cell = team.getByTestId('sit-cell').first();
  const words = (await cell.getAttribute('title'))!;
  await cell.hover();
  await expect(page.getByTestId('tap-tip')).toHaveText(words);
  await page.screenshot({ path: 'screenshots/rk48-first-hover.png' });
  await page.mouse.move(2, 2);
  await expect(page.getByTestId('tap-tip')).toHaveCount(0);
  await expect(cell).toHaveAttribute('title', words);
  // nothing is cut, and the chart needs no sideways scrolling
  await expectNoCutText(page, 'widgets');
  expect(await game.getByTestId('game-chart').evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

test('drawn at 60%: the readout is under the pointer, and as small as the widget', async ({ page }) => {
  await openKitPage(page, `show('GameChart', { game: '${GAME}' }, 0.6)`);
  await ready(page, 'game-chart');
  const track = page.getByTestId('gc-player-row').first().locator('.gc-track');
  const b = (await track.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  const tip = page.getByTestId('chart-tip');
  await expect(tip).toHaveAttribute('data-t', /\d/);
  // the middle of the row is halftime
  expect(Math.abs(Number(await tip.getAttribute('data-t')) - 1440)).toBeLessThan(15);
  const line = (await page.getByTestId('cursor-line').boundingBox())!;
  expect(Math.abs(line.x + line.width / 2 - (b.x + b.width / 2))).toBeLessThan(3);
  const [drawn, laid] = await tip.evaluate((e) => [e.getBoundingClientRect().width, (e as HTMLElement).offsetWidth]);
  expect(drawn! / laid!).toBeCloseTo(0.6, 1);
  const t = (await tip.boundingBox())!;
  expect(Math.abs(t.x - (b.x + b.width / 2))).toBeLessThan(40);
  expect(t.y + t.height <= b.y + 1 || t.y >= b.y + b.height - 1).toBe(true);
  await page.screenshot({ path: 'screenshots/rk48-game-60.png' });
});

test('names and games open Hoop Rotations in a new tab', async ({ page, context }) => {
  await openKitPage(page, `show('PlayerBars', { player: ${PLAYER}, range: 5, season: '${SEASON}' }); show('GameChart', { game: '${GAME}' })`);
  await ready(page, 'player-bars');
  await ready(page, 'game-chart');
  const links = await page.locator('.rotakit a').evaluateAll((all) => (all as HTMLAnchorElement[]).map((a) => ({ href: a.getAttribute('href')!, target: a.target })));
  expect(links.length).toBeGreaterThan(30);
  expect(links.filter((a) => a.target !== '_blank' || !/^https?:/.test(a.href))).toEqual([]);
  const opened = async (click: () => Promise<void>) => {
    const [tab] = await Promise.all([context.waitForEvent('page'), click()]);
    await tab.waitForLoadState('domcontentloaded');
    const url = tab.url();
    await tab.close();
    return url;
  };
  const name = page.getByTestId('rotakit-game-chart').getByTestId('player-link').first();
  expect(await opened(() => name.click())).toContain(`${KIT_SITE}/player/`);
  expect(await opened(() => page.getByTestId('game-link').click())).toContain(`${KIT_SITE}/game/${GAME}`);
  // anywhere on a game's row, as on his page
  expect(await opened(() => page.getByTestId('game-row').first().locator('.num').first().click())).toMatch(new RegExp(`^${KIT_SITE}/game/\\d{10}\\?`));
});

test('a played game with no data yet says so (RK-47)', async ({ page }) => {
  await oneGameBehind(page);
  await openKitPage(page, `show('GameChart', { game: '${CLE}' }); show('PlayerBars', { player: ${player.id}, team: 'ORL', season: '${CURRENT}', range: 'season' }); show('GameChart', { game: '0022699999' }); globalThis.list = await kit.teamGames('ORL')`);
  await ready(page, 'player-bars');
  const [missing, unknown] = [page.getByTestId('rotakit-game-chart').first(), page.getByTestId('rotakit-game-chart').last()];
  await expect(missing).toHaveAttribute('data-state', 'missing');
  await expect(missing).toContainText(`${LINE}.`);
  await expect(missing).toContainText('Cleveland');
  await expect(unknown).toContainText('We have no game 0022699999 in our data.');
  const bars = page.getByTestId('rotakit-player-bars');
  await expect(bars.getByTestId('missing-row')).toContainText(LINE);
  await expect(bars.getByTestId('selection-label')).toContainText(NOTE);
  const list = await page.evaluate(() => (globalThis as unknown as { list: { id: string; loaded: boolean; score: unknown }[] }).list);
  expect(list.slice(0, 2).map((g) => [g.id, g.loaded, g.score === null])).toEqual([[CLE, false, true], [lastGame.id, true, false]]);
  await page.screenshot({ path: 'screenshots/rk48-missing.png', fullPage: true });
});

test('nothing of our data is fetched before a widget is there; the pickers; a refresh keeps the drawing when the site is away', async ({ page }) => {
  const asked: string[] = [];
  page.on('request', (r) => void (r.url().includes('/data/') && asked.push(r.url())));
  await openKitPage(page, '');
  await page.waitForTimeout(500);
  expect(asked).toEqual([]);
  const got = await page.evaluate(async () => {
    const { kit } = globalThis as unknown as { kit: { TEAMS: unknown[]; ROTAKIT_API: number; searchPlayers: (q: string) => Promise<{ name: string; teams: string[] }[]> } };
    return { teams: kit.TEAMS.length, api: kit.ROTAKIT_API, hits: await kit.searchPlayers('banchero') };
  });
  expect(got.teams).toBe(30);
  expect(got.api).toBe(1);
  expect(got.hits[0]).toMatchObject({ name: 'Paolo Banchero', teams: ['ORL'] });
  await page.evaluate(() => void (globalThis as unknown as { show: (n: string, p: object) => void }).show('FirstChange', { team: 'ORL', range: 10 }));
  await ready(page, 'first-change');
  const w = page.getByTestId('rotakit-first-change');
  const boxes = w.getByTestId('sit-cell');
  const before = await boxes.allInnerTexts();
  const refresh = () => page.evaluate(() => (globalThis as unknown as { kit: { refreshData: () => void } }).kit.refreshData());
  await page.route('**/data/**', (r) => r.abort());
  await refresh();
  await expect(w).toHaveAttribute('data-state', 'old');
  expect(before.length).toBeGreaterThan(20);
  expect(await boxes.allInnerTexts()).toEqual(before);
  await page.unroute('**/data/**');
  await refresh();
  await expect(w).toHaveAttribute('data-state', 'ready');
});

test("only the whiteboard's site may read the kit and the data", async ({ page, request }) => {
  const m = (await (await request.get('/rotakit/manifest.json')).json()) as { js: string; css: string };
  for (const path of ['/rotakit/manifest.json', m.js, m.css, '/data/seasons.json', `/data/${CURRENT}/teams/ORL.json`]) {
    // everybody gets the same answer, naming the one site a browser may give the file to
    for (const origin of [WHITEBOARD_ORIGIN, 'https://example.com']) expect((await request.get(path, { headers: { origin } })).headers()['access-control-allow-origin'], path).toBe(WHITEBOARD_ORIGIN);
  }
  // in a browser: another site cannot load it
  await openKitPage(page, '', 'https://example.com');
  await expect(page.locator('body')).toHaveAttribute('data-kit', /^failed/);
  const read = (path: string) => page.evaluate((u) => fetch(u).then(() => 'read', () => 'refused'), KIT_SITE + path);
  expect(await read('/data/seasons.json')).toBe('refused');
});
