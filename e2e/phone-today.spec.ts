// RK-35 on a phone (Pixel 7): the "Today" button stays on the arrows' row, same height, no sideways scroll; ◀ three
// times then Today brings "Latest games" back with no ?date= in the address. Screenshot.

import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { slateDates } from '../src/domain/slate.ts';
import { CURRENT, index, noSidewaysScroll, schedule, settle, trackErrors } from './helpers.ts';

const latest = slateDates(index(CURRENT), schedule(CURRENT)).latestFinished!;

test('phone: Today sits on the arrows row and brings "Latest games" back', async ({ page }) => {
  const errors = trackErrors(page);
  await page.clock.setFixedTime(new Date(`${latest}T12:00:00-05:00`));
  await page.goto(`/?s=${CURRENT}`);
  await settle(page);
  const box = async (id: string) => (await page.getByTestId(id).boundingBox())!;
  const [prev, next, today] = [await box('dv-prev'), await box('dv-next'), await box('dv-today')];
  expect(Math.abs(today.y - next.y)).toBeLessThan(2);
  expect(Math.abs(today.height - prev.height)).toBeLessThan(1);
  expect(today.x).toBeGreaterThan(next.x);
  for (let i = 0; i < 3; i++) await page.getByTestId('dv-prev').tap();
  await expect(page.getByTestId('home-games-title')).not.toHaveText('Latest games');
  await noSidewaysScroll(page, 'home, three days back');
  mkdirSync('screenshots/phone', { recursive: true });
  await page.screenshot({ path: 'screenshots/phone/today-button.png' });
  await page.getByTestId('dv-today').tap();
  await expect(page.getByTestId('home-games-title')).toHaveText('Latest games');
  expect(new URL(page.url()).searchParams.has('date')).toBe(false);
  await noSidewaysScroll(page, 'home');
  expect(errors).toEqual([]);
});
