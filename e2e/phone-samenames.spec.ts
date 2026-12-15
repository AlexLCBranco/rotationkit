// RK-29 on a phone: Averages writes each player the same way (photo + last name) in its charts and tables; Home's
// date box reads in the site's words; no sideways scroll.

import { test, expect, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { noSidewaysScroll } from './helpers.ts';

const cells = (page: Page, rows: string, link: string) =>
  page.locator(rows).evaluateAll(
    (els, link) => els.map((r) => ({ id: Number(r.getAttribute('data-player')), text: (r.querySelector(link) as HTMLElement | null)?.innerText.replace(/\s+/g, ' ').trim() ?? '', photo: !!r.querySelector('.headshot') })),
    link,
  );

test('phone: Averages, one way to write a player in every chart and table (photo + last name)', async ({ page }, info) => {
  await page.goto('/team/ATL?s=2026-27');
  await expect(page.getByTestId('pattern-chart')).toBeVisible();
  await page.waitForLoadState('networkidle');
  const seen = new Map<number, Set<string>>();
  const take = async (where: string, rows: string, link: string) => {
    const got = await cells(page, rows, link);
    expect(got.length, where).toBeGreaterThan(0);
    for (const c of got) {
      expect(c.photo, `${where}: ${c.text}`).toBe(true);
      expect(c.text.split(' ').length, `${where}: "${c.text}" is a last name`).toBeLessThanOrEqual(2);
      (seen.get(c.id) ?? seen.set(c.id, new Set()).get(c.id)!).add(c.text);
    }
  };
  await take('Typical stints', '[data-testid=pattern-chart] [data-testid=player-row]', '.gc-name .short');
  await take('Minutes & fouls', '[data-testid=avg-row]', '[data-testid=player-name] a');
  await take('Closers', '[data-testid=closers-row]', '[data-testid=player-name] a');
  await noSidewaysScroll(page, 'averages');
  await page.getByRole('button', { name: 'Heat map', exact: true }).tap();
  await take('Heat map', '[data-testid=team-grid] [data-testid=player-row]', '.tp-player a');
  await page.getByRole('button', { name: 'Game by game', exact: true }).tap();
  await take('Game by game', '[data-testid=game-by-game] [data-testid=player-row]', '.gc-name a');
  for (const [id, texts] of seen) expect([...texts], `player ${id}`).toHaveLength(1);
  await noSidewaysScroll(page, 'averages game by game');
  mkdirSync('screenshots/phone', { recursive: true });
  await page.screenshot({ path: 'screenshots/phone/averages-same-names.png', fullPage: true });
  await info.attach('averages', { path: 'screenshots/phone/averages-same-names.png', contentType: 'image/png' });
});

test.describe('browser set to Portuguese (Brazil)', () => {
  test.use({ locale: 'pt-BR' });
  test('phone: Home\'s date box reads "Sun · Dec 13, 2026"', async ({ page }, info) => {
    await page.goto('/?date=2026-12-13&s=2026-27');
    await expect(page.getByTestId('dv-day')).toHaveText(/Sun · Dec 13, 2026/);
    await noSidewaysScroll(page, 'home');
    mkdirSync('screenshots/phone', { recursive: true });
    await page.screenshot({ path: 'screenshots/phone/home-date-box.png' });
    await info.attach('home', { path: 'screenshots/phone/home-date-box.png', contentType: 'image/png' });
  });
});
