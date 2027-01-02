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

const BARS = `{ player: ${PLAYER}, range: 10, season: '${SEASON}'`;
const WIDGETS = [
  ["a player's bars", 'PlayerBars', 'player-bars', BARS],
  ["a player's whole season", 'PlayerBars', 'player-bars', BARS.replace('range: 10', "range: 'season'")],
  ['one game', 'GameChart', 'game-chart', `{ game: '${GAME}', team: 'POR'`],
  ["a team's first changes", 'FirstChange', 'first-change', `{ team: 'ORL', range: 10, season: '${SEASON}'`],
  ["a player's first changes", 'FirstChange', 'first-change', BARS],
] as const;

/** What of a widget lies outside its box, scrolls or is cut, how much of the box it takes, and its smallest text (laid out). */
const layoutOf = (widget: Locator) =>
  widget.evaluate((root) => {
    const b = root.getBoundingClientRect();
    const inner = root.querySelector('.rotakit-in')!.getBoundingClientRect();
    const seen = [...root.querySelectorAll<HTMLElement>('*')].filter((e) => {
      const r = e.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });
    const name = (e: Element) => `${e.tagName}.${e.getAttribute('class') ?? ''} ${(e.textContent ?? '').slice(0, 30)}`;
    const out = (e: Element) => {
      const r = e.getBoundingClientRect();
      return r.left < b.left - 1 || r.right > b.right + 1 || r.top < b.top - 1 || r.bottom > b.bottom + 1;
    };
    const scrolls = (e: HTMLElement) => /auto|scroll/.test(getComputedStyle(e).overflow) || (e.closest('svg') === null && /hidden|clip/.test(getComputedStyle(e).overflow) && e.scrollWidth > e.clientWidth + 1 && !e.matches('.bar, .gc-bar, .bar-part'));
    // a chart's rows: name and minutes, then the bars, then the fouls, none over another
    const over = [...root.querySelectorAll('.gc-row')].filter((r) => {
      const [left, track, pf] = ['.gc-left', '.gc-track', '.gc-pf'].map((c) => r.querySelector(c)!.getBoundingClientRect());
      return left!.right > track!.left + 1 || track!.right > pf!.left + 1;
    });
    const texts = seen.filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()));
    return {
      outside: seen.filter(out).map(name),
      over: over.map(name),
      scrolls: [root as HTMLElement, ...seen].filter((e) => scrolls(e)).map(name),
      box: [b.width, b.height].map(Math.round),
      fills: [inner.width / b.width, inner.height / b.height],
      smallest: Math.min(...texts.map((e) => parseFloat(getComputedStyle(e).fontSize))),
      font: getComputedStyle(root.querySelector('.wb-title')!).fontStyle,
    };
  });
const settled = async (page: Page, widget: Locator) => {
  let was = '';
  await expect
    .poll(async () => {
      const now = await widget.evaluate((e) => e.innerHTML);
      const same = now === was;
      was = now;
      return same;
    })
    .toBe(true);
  await page.waitForTimeout(100);
};

for (const [name, what, kind, props] of WIDGETS)
  test(`${name}: everything is inside the box it is given, at any shape, and readable with none`, async ({ page }) => {
    for (const [width, height] of [[600, 300], [300, 600], [1400, 500], [0, 0]] as const) {
      await openKitPage(page, `show('${what}', ${props}${width ? `, width: ${width}, height: ${height}` : ''} })`);
      await ready(page, kind);
      const w = page.getByTestId(`rotakit-${kind}`);
      await settled(page, w);
      const l = await layoutOf(w);
      const at = `${width} x ${height}`;
      expect(l.outside, at).toEqual([]);
      expect(l.over, at).toEqual([]);
      expect(l.scrolls, at).toEqual([]);
      expect(l.smallest, at).toBeGreaterThanOrEqual(12);
      if (width) {
        expect(l.box, at).toEqual([width, height]);
        // it fills the box in one direction at least
        expect(Math.max(...l.fills), at).toBeGreaterThan(0.97);
        expect(Math.max(...l.fills), at).toBeLessThanOrEqual(1.001);
      } else {
        expect(l.fills.map((n) => Math.round(n * 100)), at).toEqual([100, 100]);
        // its own size fits the owner's page (1900 x 870), so its text is at least 12 px there
        expect(l.box[0]!, at).toBeLessThanOrEqual(kind === 'player-bars' && name.includes('season') ? 2150 : 900);
        expect(l.box[1]!, at).toBeLessThanOrEqual(870);
      }
      // the whiteboard's own loud styles do not reach it, nor its styles the whiteboard
      expect(l.font).toBe('normal');
      await expect(page.locator('#mine')).toHaveCSS('color', 'rgb(255, 0, 0)');
      await expect(page.locator('#mine')).toHaveCSS('font-size', '22px');
      if (width === 600 || !width) await w.screenshot({ path: `screenshots/rk49-${name.replace(/\W+/g, '-')}${width ? '-600x300' : ''}.png` });
    }
    });

test("the site's own page has none of the widgets' look", async ({ page }) => {
  for (const url of [`/player/ORL/${PLAYER}?s=${SEASON}&w=10`, `/game/${GAME}?t=POR`]) {
    await page.goto(url);
    await settle(page);
    await expect(page.getByTestId(url.startsWith('/player') ? 'player-head' : 'game-head')).toBeVisible();
    await expect(page.locator('.rotakit, .gc-board, [class*="wb-"], .gc-foul-mark')).toHaveCount(0);
  }
});

test('the three widgets, each with its hover readout, at full size', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await openKitPage(page, `show('PlayerBars', { player: ${PLAYER}, range: 5, season: '${SEASON}' }); show('GameChart', { game: '${GAME}' }); show('FirstChange', { team: 'ORL', range: 'season' });`);
  for (const k of ['player-bars', 'game-chart', 'first-change']) await ready(page, k);
  const bars = page.getByTestId('rotakit-player-bars');
  await expect(bars.getByTestId('player-avg-top')).toContainText('Average');
  await bars.getByTestId('pl-stint').first().hover();
  await expect(page.getByTestId('tap-tip')).toContainText(/→/);
  const game = page.getByTestId('rotakit-game-chart');
  await game.getByTestId('stint').first().hover();
  await expect(page.getByTestId('chart-tip').getByTestId('readout-lineup')).toHaveCount(2);
  await page.screenshot({ path: 'screenshots/rk49-game-hover.png' });
  const team = page.getByTestId('rotakit-first-change');
  const cell = team.getByTestId('sit-cell').first();
  const words = (await cell.getAttribute('title'))!;
  await cell.hover();
  await expect(page.getByTestId('tap-tip')).toHaveText(words);
  await page.screenshot({ path: 'screenshots/rk49-first-hover.png' });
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
  expect(Math.abs(line.x + line.width / 2 - (b.x + b.width / 2))).toBeLessThan(5); // (the middle is the halftime gap: the line stands at its edge)
  const [drawn, laid] = await tip.evaluate((e) => [e.getBoundingClientRect().width, (e as HTMLElement).offsetWidth]);
  expect(drawn! / laid!).toBeCloseTo(0.6, 1);
  const t = (await tip.boundingBox())!;
  expect(Math.abs(t.x - (b.x + b.width / 2))).toBeLessThan(40);
  expect(t.y + t.height <= b.y + 1 || t.y >= b.y + b.height - 1).toBe(true);
  await page.screenshot({ path: 'screenshots/rk49-game-60.png' });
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
  await expect(bars.getByTestId('player-avg-top')).toContainText(NOTE);
  const list = await page.evaluate(() => (globalThis as unknown as { list: { id: string; loaded: boolean; score: unknown }[] }).list);
  expect(list.slice(0, 2).map((g) => [g.id, g.loaded, g.score === null])).toEqual([[CLE, false, true], [lastGame.id, true, false]]);
  await page.screenshot({ path: 'screenshots/rk49-missing.png', fullPage: true });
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
