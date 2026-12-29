// RK-68 (private build, phone): a game while it is played, on its own page and on a player's.

import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { CURRENT, expectNoCutText, noSidewaysScroll, settle, trackErrors } from './helpers.ts';
import { livePage, onIt } from './liveStub.ts';
import { CLE } from './notLoadedData.ts';

test.afterEach(({ page }) => page.unrouteAll({ behavior: 'ignoreErrors' }));

for (const [name, url] of [
  ['game', `/game/${CLE}?t=ORL&s=${CURRENT}`],
  ['player', `/player/ORL/${onIt.id}?s=${CURRENT}`],
] as const)
  test(`${name} page: the LIVE line whole, the bars grow, nothing scrolls sideways`, async ({ page }) => {
    mkdirSync('screenshots', { recursive: true });
    const errors = trackErrors(page);
    const stub = await livePage(page);
    await page.goto(url);
    await settle(page);
    const line = page.getByTestId('live-line');
    await expect(line).toContainText('LIVE · Q3 4:12 · updated');
    const box = (await line.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(390);
    const bar = name === 'game' ? page.locator(`[data-testid=gc-player-row][data-player="${onIt.id}"] [data-testid=stint]`).last() : page.getByTestId('live-row').getByTestId('pl-stint').last();
    const before = (await bar.boundingBox())!.width;
    await line.scrollIntoViewIfNeeded();
    await page.screenshot({ path: `screenshots/rk68-phone-${name}.png` });
    stub.now = 1908 + 90;
    await page.clock.fastForward(61_000);
    await expect(line).toContainText('Q3 2:42');
    await expect.poll(async () => (await bar.boundingBox())!.width).toBeGreaterThan(before);
    await expectNoCutText(page, name);
    await noSidewaysScroll(page, name);
    expect(errors).toEqual([]);
  });
