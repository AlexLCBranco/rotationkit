// RK-35 (desktop): the "Today" button of Home's day picker. The clock is pinned to the latest day with finished
// games (US Eastern), so "Today" is the page's own first day: ◀ three times, Today → "Latest games" again, no ?date=.
// Expected days come from the committed data through the same domain functions.

import { test, expect } from '@playwright/test';
import { slateDates } from '../src/domain/slate.ts';
import { todayTarget } from '../src/domain/today.ts';
import { CURRENT, index, schedule, settle, trackErrors } from './helpers.ts';

const { dates, latestFinished } = slateDates(index(CURRENT), schedule(CURRENT));
const latest = latestFinished!;
/** Noon US Eastern on that day (EST and EDT both give the same date at noon). */
const noonET = (d: string) => new Date(`${d}T12:00:00-05:00`);

test('Today: three days back with ◀, Today brings "Latest games" back and the address has no date', async ({ page }) => {
  const errors = trackErrors(page);
  await page.clock.setFixedTime(noonET(latest));
  await page.goto(`/?s=${CURRENT}`);
  await settle(page);
  const today = page.getByTestId('dv-today');
  await expect(page.getByTestId('home-games-title')).toHaveText('Latest games');
  await expect(today).toHaveAttribute('aria-pressed', 'true');
  await expect(today).toHaveAttribute('title', /Open today's games .*You are on it/);
  for (let i = 0; i < 3; i++) await page.getByTestId('dv-prev').click();
  const back = dates[dates.indexOf(latest) - 3]!;
  await expect(page.getByTestId('dv-date')).toHaveValue(back);
  await expect(page).toHaveURL(new RegExp(`date=${back}`));
  await expect(page.getByTestId('home-games-title')).not.toHaveText('Latest games');
  await expect(today).toHaveAttribute('aria-pressed', 'false');
  await today.click();
  await expect(page.getByTestId('home-games-title')).toHaveText('Latest games');
  await expect(page.getByTestId('dv-date')).toHaveValue(latest);
  expect(new URL(page.url()).searchParams.has('date')).toBe(false);
  await expect(today).toHaveAttribute('aria-pressed', 'true');
  // "on": pressing again changes nothing
  await today.click();
  expect(new URL(page.url()).searchParams.has('date')).toBe(false);
  expect(errors).toEqual([]);
});

test('Today on a day with no games opens the latest day with games and says so', async ({ page }) => {
  // the first gap of at least one day between two days with games, before the latest finished day
  const i = dates.findIndex((d, k) => k > 0 && d < latest && Date.parse(d) - Date.parse(dates[k - 1]!) > 86_400_000);
  test.skip(i < 0, 'no day without games in the data');
  const gapDay = new Date(Date.parse(dates[i - 1]!) + 86_400_000).toISOString().slice(0, 10);
  const want = todayTarget(dates, gapDay)!;
  expect(want).toBe(dates[i - 1]);
  await page.clock.setFixedTime(noonET(gapDay));
  await page.goto(`/?s=${CURRENT}`);
  await settle(page);
  const today = page.getByTestId('dv-today');
  await expect(today).toHaveAttribute('data-target', want);
  await expect(today).toHaveAttribute('title', /^No games today\. Opens the latest day with games/);
  await today.click();
  await expect(page.getByTestId('dv-date')).toHaveValue(want);
  await expect(page).toHaveURL(new RegExp(`date=${want}`));
  await expect(today).toHaveAttribute('aria-pressed', 'true');
});
