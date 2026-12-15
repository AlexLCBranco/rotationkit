// RK-20 (desktop): Home, the start page. The bare address opens it for everyone (a remembered team no longer
// sends the visitor to its latest game); the menu's first place is "Home"; old By day addresses open the same page
// on their day; the big search finds teams and players; "Jump back in" names the last team and player opened; the 30
// teams are drawn open; the day's games follow.

import { test, expect } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import { CURRENT, index, noSidewaysScroll, settle, trackErrors } from './helpers.ts';
import { slateDates } from '../src/domain/slate.ts';
import { SITE_TAGLINE } from '../src/app/site.ts';
import type { ScheduleEntry } from '../src/domain/types.ts';

const schedule = (s: string) => JSON.parse(readFileSync(`data/${s}/schedule.json`, 'utf8')) as ScheduleEntry[];
const latest = slateDates(index(CURRENT), schedule(CURRENT)).latestFinished!;

test('with a remembered team the bare address shows Home, not a game; the menu starts with Home', async ({ page }, info) => {
  const errors = trackErrors(page);
  await page.addInitScript(() => localStorage.setItem('rk.team', 'ORL'));
  await page.goto('/');
  await settle(page);
  await expect(page).toHaveURL(/:\d+\/$/);
  await expect(page.getByTestId('home-top')).toBeVisible();
  await expect(page.locator('h1')).toHaveText(SITE_TAGLINE);
  await expect(page.getByTestId('game-list')).toHaveCount(0);
  await expect(page.getByTestId('tab-day')).toHaveAttribute('aria-current', 'page');
  const tabs = page.getByTestId('where-tabs').getByRole('button');
  await expect(tabs.first()).toHaveText('Home');
  await expect(tabs.filter({ hasText: 'By day' })).toHaveCount(0);
  // the day's games: the latest day with finished games
  await expect(page.getByTestId('dv-date')).toHaveValue(latest);
  await expect(page.getByTestId('home-games-title')).toHaveText('Latest games');
  await expect(page.getByTestId('dv-side').first()).toBeVisible();
  // the 30 teams, drawn open
  await expect(page.getByTestId('home-team-picker-panel').locator('.tpk-team')).toHaveCount(30);
  await noSidewaysScroll(page, 'home');
  mkdirSync('screenshots', { recursive: true });
  await page.screenshot({ path: `screenshots/home-${info.project.name}.png`, fullPage: true });
  // the logo and the site name lead to Home from anywhere
  await page.goto('/leaders?s=2025-26');
  await page.locator('.brand').click();
  await expect(page).toHaveURL(/:\d+\/$/);
  await expect(page.getByTestId('home-top')).toBeVisible();
  expect(errors).toEqual([]);
});

test('an old By day address with a date opens Home on that day', async ({ page }) => {
  await page.goto('/games?view=day&date=2025-11-10&s=2025-26');
  await expect(page.getByTestId('home-top')).toBeVisible();
  await expect(page.getByTestId('dv-date')).toHaveValue('2025-11-10');
  await expect(page.getByTestId('home-games-title')).toHaveText('Games on Nov 10, 2025');
  await expect(page.getByTestId('tab-day')).toHaveAttribute('aria-current', 'page');
});

test('typing "bos" in the search and pressing Enter opens Boston; a player name finds him', async ({ page }) => {
  await page.goto('/');
  const box = page.getByTestId('home-search-input');
  await box.fill('bos');
  await expect(page.getByTestId('home-search-results').getByTestId('go-item').first()).toContainText('Boston Celtics');
  await box.press('Enter');
  await expect(page).toHaveURL(/\/game\/\d+\?.*t=BOS/);
  await page.goto('/');
  await page.getByTestId('home-search-input').fill('jalen johnson');
  const hit = page.getByTestId('home-search-results').getByTestId('search-result').first();
  await expect(hit).toContainText('Jalen Johnson');
  await hit.click();
  await expect(page).toHaveURL(/\/player\/[A-Z]{3}\/\d+/);
});

test('"Jump back in" is absent on a first visit and names the last team and player after visiting them', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('dv-side').first()).toBeVisible();
  await expect(page.getByTestId('home-back')).toHaveCount(0);
  // looking around without picking a team keeps none
  await page.getByTestId('tab-games').click();
  await expect(page.getByTestId('game-list')).toBeVisible();
  await page.getByTestId('tab-day').click();
  await expect(page.getByTestId('home-back')).toHaveCount(0);
  // visit a player page (Orlando), then a team (Boston)
  await page.goto('/player/ORL/1631094?s=2025-26');
  await expect(page.getByTestId('pl-stint').first()).toBeVisible();
  const name = await page.evaluate(() => (JSON.parse(localStorage.getItem('rk.recent') ?? '[]') as { name: string }[])[0]?.name);
  expect(name).toBeTruthy();
  await page.goto('/team/BOS?s=2025-26');
  await page.locator('.brand').click();
  await expect(page.getByTestId('home-back-team')).toContainText('Boston Celtics');
  await expect(page.getByTestId('home-back-player')).toContainText(name!);
  await page.getByTestId('home-back-player').click();
  await expect(page).toHaveURL(/\/player\/ORL\/1631094\?/);
  // his page was the last one with a team: Orlando is now the last team
  await page.locator('.brand').click();
  await expect(page.getByTestId('home-back-team')).toContainText('Orlando Magic');
  await page.getByTestId('home-back-team').click();
  await expect(page).toHaveURL(/\/game\/\d+\?.*t=ORL/);
});

test('picking a team in the open panel opens its latest game; the first game card is on the first screen', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('dv-game').first()).toBeVisible();
  const top = await page.getByTestId('dv-game').first().evaluate((e) => e.getBoundingClientRect().top);
  expect(top).toBeLessThan(900);
  await page.getByTestId('home-team-picker-panel').locator('[data-value="MIA"]').click();
  const mia = index(CURRENT).filter((e) => e.home === 'MIA' || e.away === 'MIA').at(-1)!;
  await expect(page).toHaveURL(new RegExp(`/game/${mia.id}\\?.*t=MIA`));
});
