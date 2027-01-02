// RK-63 (private build): from a player, one click to the owner's other tools. The clock stands on the day after the last
// loaded game (nothingMissing). The links are read, never opened: no request leaves for the other sites.

import { test, expect, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { gameBoardUrl, statLineShiftUrl, statmuseUrl, teamScheduleUrl, wowyUrl } from '../src/app/gameLinks.ts';
import { lastPlayed, nextGame } from '../src/domain/nextGame.ts';
import type { Game, ScheduleEntry } from '../src/domain/types.ts';
import { CURRENT, expectNoCutText, noSidewaysScroll, settle, trackErrors } from './helpers.ts';
import { nothingMissing } from './notLoadedData.ts';

const MITCHELL = `/player/MIA/1630558?s=${CURRENT}`;
const hint = (page: Page) => page.getByTestId('hint');
const read = async <T>(page: Page, path: string) => (await (await page.request.get(`/data/${CURRENT}/${path}`)).json()) as T;
const boxOf = (g: { date: string; away: string; home: string }) => `https://hoopsjunkie.io/games/${g.date}/${g.away}-vs-${g.home}`.toLowerCase();

test('six buttons under his team, each to a new tab, each saying what a click does', async ({ page }) => {
  const errors = trackErrors(page);
  mkdirSync('screenshots', { recursive: true });
  await nothingMissing(page);
  await page.goto(MITCHELL);
  await settle(page);
  const games = await read<Game[]>(page, 'teams/MIA.json');
  const schedule = await read<ScheduleEntry[]>(page, 'schedule.json');
  const today = await page.evaluate(() => new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' }));
  const next = nextGame(schedule, 'MIA', new Set(games.map((g) => g.id)), today)!;
  const name = games.flatMap((g) => g.players).find((p) => p.id === 1630558)!.name;

  const row = page.getByTestId('player-tools');
  const WANT: [string, string, string, string][] = [
    ['statmuse', 'StatMuse', statmuseUrl(name), 'Click: open him on the StatMuse builder in a new tab'],
    ['box', 'Box', boxOf(lastPlayed(games, [], 'MIA', CURRENT)!), 'Click: open the box score on Hoops Junkie in a new tab'],
    ['cal', 'CAL', teamScheduleUrl('MIA'), 'Click: open their schedule on CalendarKit in a new tab'],
    ['board', 'Board', gameBoardUrl(next.id), "Click: open this game's board on the whiteboard in a new tab"],
    ['wowy', 'WOWY', wowyUrl({ id: 1630558, team: 'MIA', season: CURRENT }), 'Click: open him on databallr in a new tab'],
    ['shift', 'Stat line shift', statLineShiftUrl({ id: 1630558, team: 'MIA', season: CURRENT }), 'Click: open him on databallr in a new tab'],
  ];
  await expect(row.locator('a')).toHaveText(WANT.map((w) => w[1]));
  for (const [id, , href, click] of WANT) {
    const a = row.getByTestId(`tool-${id}`);
    await expect(a).toHaveAttribute('href', href);
    await expect(a).toHaveAttribute('target', '_blank');
    await a.hover();
    await expect(hint(page)).toContainText(click);
  }
  await page.screenshot({ path: 'screenshots/rk63-tools.png' });
  await noSidewaysScroll(page, 'player page');
  await expectNoCutText(page, 'player page');
  expect(errors).toEqual([]);
});

test('a low window: the buttons stand beside his photo, over nothing', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 620 });
  await page.goto(`/player/OKC/1628983?s=${CURRENT}`); // the longest name
  await settle(page);
  const title = (await page.getByTestId('player-title').boundingBox())!;
  const links = page.getByTestId('player-tools').locator('a');
  await expect(links.first()).toBeVisible();
  for (const a of await links.all()) {
    const b = (await a.boundingBox())!;
    expect(b.y + b.height).toBeLessThanOrEqual(title.y);
    await a.click({ trial: true });
  }
  await page.screenshot({ path: 'screenshots/rk63-low.png' });
});

test('no next game: no Board button, the others stay', async ({ page }) => {
  await nothingMissing(page);
  await page.route(`**/data/${CURRENT}/schedule.json`, (r) => r.fulfill({ json: [] }));
  await page.goto(MITCHELL);
  await settle(page);
  await expect(page.getByTestId('player-tools').locator('a')).toHaveText(['StatMuse', 'Box', 'CAL', 'WOWY', 'Stat line shift']);
});

test("a roster line under the mouse: StatMuse and Box for that team-mate, and the line does not move", async ({ page }) => {
  await nothingMissing(page);
  await page.goto(MITCHELL);
  await settle(page);
  const line = page.locator('[data-testid=roster-player]:not([aria-current=true])').first();
  await expect(line).toBeVisible();
  const mate = await line.evaluate((e) => Number(e.querySelector('a[href*="/player/"]')!.getAttribute('href')!.match(/\/(\d+)(?:\?|$)/)![1]));
  const games = await read<Game[]>(page, 'teams/MIA.json');
  const name = games.flatMap((g) => g.players).find((p) => p.id === mate)!.name;
  const tools = line.getByTestId('roster-tools');
  await expect(tools).toHaveCSS('opacity', '0');
  const before = await line.boundingBox();
  await line.hover({ position: { x: 30, y: 8 } });
  await expect(tools).toHaveCSS('opacity', '1');
  expect((await tools.boundingBox())!.x).toBeLessThan((await line.locator('.pl-roster-min').boundingBox())!.x); // over the whole minutes
  expect(await line.boundingBox()).toEqual(before);
  await expect(tools.locator('a')).toHaveText(['StatMuse', 'Box']);
  await expect(tools.getByTestId('tool-statmuse')).toHaveAttribute('href', statmuseUrl(name));
  await expect(tools.getByTestId('tool-box')).toHaveAttribute('href', boxOf(lastPlayed(games, [], 'MIA', CURRENT)!));
  await page.screenshot({ path: 'screenshots/rk63-roster.png' });
  await tools.getByTestId('tool-statmuse').hover();
  await expect(hint(page)).toContainText('Click: open him on the StatMuse builder in a new tab');
});
