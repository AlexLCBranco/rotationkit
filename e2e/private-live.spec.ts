// RK-68 (private build): a game while it is played. The server function is a stand-in (liveStub.ts).

import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { CURRENT, expectNoCutText, noSidewaysScroll, settle, trackErrors } from './helpers.ts';
import { finished, livePage, onIt, setInView, TIP } from './liveStub.ts';
import { CLE, lastGame, NOTE } from './notLoadedData.ts';

const GAME = `/game/${CLE}?t=ORL&s=${CURRENT}`;
const HIM = `/player/ORL/${onIt.id}?s=${CURRENT}`;
const MINUTE = 61_000;

test.beforeEach(() => void mkdirSync('screenshots', { recursive: true }));
test.afterEach(({ page }) => page.unrouteAll({ behavior: 'ignoreErrors' }));

test('the game page: LIVE line beside the score, a bar that grows between two answers, one request a minute', async ({ page }) => {
  const errors = trackErrors(page);
  const stub = await livePage(page);
  await page.goto(GAME);
  await settle(page);
  const line = page.getByTestId('live-line');
  await expect(line).toContainText(/^LIVE · Q3 4:12 · updated \d+ s ago/);
  await expect(line).toHaveCSS('color', 'rgb(255, 107, 99)');
  const head = page.getByTestId('game-head');
  await expect(head).not.toContainText('Final');
  await expect(page.getByTestId('margin-final')).toHaveText(/^Now /);
  // four quarters on the axis, nothing drawn past the clock
  await expect(page.locator('.gc-team').first().locator('.gc-qname')).toHaveText(['Q1', 'Q2', 'Q3', 'Q4']);
  const bar = page.locator(`[data-testid=gc-player-row][data-player="${onIt.id}"] [data-testid=stint]`).last();
  await expect(bar).toHaveAttribute('data-end', '1908');
  // a man on the bench can still come in
  await expect(page.locator('.gc-dnp-head').first()).toContainText('Not in the game yet');
  await expect(page.locator('.gc-team').filter({ hasText: 'DNP' })).toHaveCount(0);
  const before = (await bar.boundingBox())!.width;
  expect(stub.asked).toBe(1);
  await page.screenshot({ path: 'screenshots/rk68-game.png' });
  await page.clock.fastForward(20_000);
  await expect(line).toContainText(/updated 2\d s ago/);
  expect(stub.asked).toBe(1);
  stub.now = 1908 + 60;
  await page.clock.fastForward(MINUTE - 20_000);
  await expect(line).toContainText('LIVE · Q3 3:12');
  await expect(bar).toHaveAttribute('data-end', '1968');
  expect((await bar.boundingBox())!.width).toBeGreaterThan(before);
  expect(stub.asked).toBe(2);
  // the line on the chart stops at "now"
  await page.locator('.gc-box').first().evaluate((b) => (b.scrollLeft = b.scrollWidth));
  const row = page.locator('.gc-box').first();
  const box = (await row.boundingBox())!;
  await page.mouse.click(box.x + box.width - 80, box.y + 120);
  await expect(page.getByTestId('cursor-clock')).toContainText('Q3 3:12');
  await expect(page.getByTestId('cursor-team').first().getByTestId('cursor-player')).toHaveCount(5);
  await expectNoCutText(page, 'live game');
  await noSidewaysScroll(page, 'live game');
  expect(errors).toEqual([]);
});

test('a tab out of view asks nothing; back in view it asks at once', async ({ page }) => {
  const stub = await livePage(page);
  await page.goto(GAME);
  await expect(page.getByTestId('live-line')).toContainText('Q3 4:12');
  await setInView(page, false);
  await page.clock.runFor(30 * 60_000);
  expect(stub.asked).toBe(1);
  stub.now = 2200;
  await setInView(page, true);
  await expect(page.getByTestId('live-line')).toContainText('Q4');
  expect(stub.asked).toBe(2);
});

test('no answer: the bars stay, "live data stopped at"; it goes on by itself', async ({ page }) => {
  const stub = await livePage(page);
  await page.goto(GAME);
  const line = page.getByTestId('live-line');
  await expect(line).toContainText('Q3 4:12');
  stub.now = 'down';
  await page.clock.fastForward(MINUTE);
  await expect(line).toHaveText(/^live data stopped at Q3 4:12/);
  await expect(page.locator(`[data-testid=gc-player-row][data-player="${onIt.id}"] [data-testid=stint]`).last()).toHaveAttribute('data-end', '1908');
  stub.now = 1968;
  await page.clock.fastForward(MINUTE);
  await expect(line).toContainText('LIVE · Q3 3:12');
});

test('over: it says so, asks no more, and shows the stored game once it is there', async ({ page }) => {
  const stub = await livePage(page, 'final');
  await page.goto(GAME);
  const line = page.getByTestId('live-line');
  await expect(line).toHaveText(/^final, full data in up to an hour/);
  await page.clock.runFor(9 * 60_000);
  expect(stub.asked).toBe(1);
  await expect(line).toBeVisible();
  // the data job has it now: the real files
  for (const f of ['index.json', 'schedule.json', 'teams/*.json', 'quarters.json', 'appearances.json']) await page.unroute(`**/data/${CURRENT}/${f}`);
  await page.clock.runFor(2 * 60_000);
  await expect(page.locator(`[data-testid=list-row][data-id="${CLE}"]`)).toBeVisible();
  await expect(page.getByTestId('game-title-date')).toContainText('Final');
  await expect(line).toHaveCount(0);
  expect(stub.asked).toBe(1);
});

test('not started: the page waits, and shows the game by itself; no 4th quarter yet', async ({ page }) => {
  const stub = await livePage(page, 'soon');
  await page.goto(GAME);
  await expect(page.getByTestId('live-wait')).toContainText('It shows here by itself after the first play.');
  stub.now = 300;
  await page.clock.fastForward(MINUTE);
  await expect(page.getByTestId('live-line')).toContainText('LIVE · Q1 7:00');
  await page.getByTestId('how-q4').click();
  await expect(page.getByTestId('live-no-q4')).toBeVisible();
  stub.now = 2400;
  await page.clock.fastForward(MINUTE);
  await expect(page.getByTestId('q4-chart')).toBeVisible();
});

test('a finished game asks nothing', async ({ page }) => {
  const stub = await livePage(page);
  await page.goto(`/game/${lastGame.id}?t=ORL&s=${CURRENT}`);
  await settle(page);
  await page.clock.runFor(5 * 60_000);
  expect(stub.asked).toBe(0);
  // its list has the live one on top: a click opens it
  const row = page.locator(`[data-testid=upcoming-row][data-id="${CLE}"]`);
  await expect(row.getByTestId('upcoming-status')).toHaveText('LIVE');
  await expect(row).toHaveCSS('opacity', '1');
  await row.getByTestId('upcoming-status').click();
  await expect(page).toHaveURL(new RegExp(`/game/${CLE}`));
  await expect(page.getByTestId('live-line')).toBeVisible();
  await page.getByTestId('prev-game').click();
  await expect(page).toHaveURL(new RegExp(`/game/${lastGame.id}`));
});

test('Home and a link to the game open it too', async ({ page }) => {
  await livePage(page);
  await page.goto(`/?date=2026-12-16&s=${CURRENT}`);
  await settle(page);
  const card = page.locator(`[data-testid=dv-game][data-game="${CLE}"]`);
  await expect(card.getByTestId('dv-live')).toHaveText('· LIVE');
  await card.getByTestId('dv-side').first().click();
  await expect(page.getByTestId('live-line')).toBeVisible();
  await page.goto(`/?game=${CLE}`);
  await expect(page.getByTestId('live-line')).toBeVisible();
});

for (const width of [1280, 1900])
  test(`his page, ${width} px: the live row on top grows; no average counts it`, async ({ page }) => {
    const errors = trackErrors(page);
    await page.setViewportSize({ width, height: 900 });
    const stub = await livePage(page);
    await page.goto(HIM);
    await settle(page);
    const head = page.getByTestId('live-head');
    await expect(head).toContainText('LIVE · Q3 4:12 · updated');
    await expect(head.getByTestId('live-where')).toHaveText('on the court now');
    await expect(head.getByTestId('live-score')).toHaveText(/^[A-Z]{3} \d+ @ [A-Z]{3} \d+$/);
    await expect(page.getByTestId('next-line')).toContainText('playing now');
    const row = page.getByTestId('live-row');
    const bar = row.getByTestId('pl-stint').last();
    // on the same clock as every other row
    const [a, b] = [(await row.locator('.track').boundingBox())!, (await page.getByTestId('game-row').first().locator('.track').boundingBox())!];
    expect(Math.abs(a.x - b.x) + Math.abs(a.width - b.width)).toBeLessThanOrEqual(1);
    const edge = (x: { x: number; width: number }) => x.x + x.width;
    const at = edge((await bar.boundingBox())!);
    // (the row's clock is as long as his longest game: one overtime)
    expect(Math.abs(at - (a.x + (a.width * 1908) / (2880 + 300)))).toBeLessThanOrEqual(2);
    const [avg, games] = [await page.getByTestId('player-avg-top').innerText(), await page.getByTestId('game-row').count()];
    expect(avg).not.toContain(NOTE);
    await page.screenshot({ path: `screenshots/rk68-player-${width}.png` });
    stub.now = 1908 + 60;
    await page.clock.fastForward(MINUTE);
    await expect(head).toContainText('Q3 3:12');
    await expect.poll(async () => edge((await bar.boundingBox())!)).toBeGreaterThan(at);
    expect(stub.asked).toBe(2);
    expect(await page.getByTestId('player-avg-top').innerText()).toBe(avg);
    expect(await page.getByTestId('game-row').count()).toBe(games);
    await bar.hover();
    await expect(page.getByTestId('readout')).toContainText("Click: open this game's rotation chart");
    await expectNoCutText(page, 'live player');
    await noSidewaysScroll(page, 'live player');
    await row.locator('.name').click({ position: { x: 3, y: 3 } });
    await expect(page.getByTestId('live-line')).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`/game/${CLE}`));
    expect(stub.asked).toBe(2); // the game's page uses the answer the player's page just had
    expect(errors).toEqual([]);
  });

test('his page: filters that would not hold the game leave it out; a team-mate who does not play says so', async ({ page }) => {
  await livePage(page);
  await page.goto(`${HIM}&v=${finished.home.tri === 'ORL' ? 'away' : 'home'}`);
  await settle(page);
  await page.waitForResponse('**/api/live?*').catch(() => null);
  await expect(page.getByTestId('live-row')).toHaveCount(0);
  await page.goto(`${HIM}&show=q4`);
  await settle(page);
  await expect(page.getByTestId('live-row')).toBeVisible();
  const out = finished.inactive?.find((p) => p.team === 'ORL') ?? finished.players.find((p) => p.team === 'ORL' && !p.played);
  if (!out) return;
  await page.goto(`/player/ORL/${out.id}?s=${CURRENT}`);
  await expect(page.getByTestId('live-row')).toBeVisible();
  await expect(page.getByTestId('live-where')).toHaveCount(finished.inactive?.includes(out as never) ? 0 : 1);
});

test('four hours after the start the page asks no more', async ({ page }) => {
  const stub = await livePage(page);
  await page.goto(GAME);
  await expect(page.getByTestId('live-line')).toBeVisible();
  await page.clock.fastForward(TIP + 4 * 3_600_000 - (TIP + 90 * 60_000) + 1000);
  await expect(page.getByTestId('live-line')).toContainText('live data stopped at');
  const n = stub.asked;
  await page.clock.fastForward(10 * 60_000);
  expect(stub.asked).toBe(n);
});
