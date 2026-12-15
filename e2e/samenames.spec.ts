// RK-29: a player is written the same way in every chart and table of a page; a date the same way across the site.

import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

const FULL = new Map((JSON.parse(readFileSync('dist/data/2026-27/players.json', 'utf8')) as [number, string, string[]][]).map(([id, n]) => [id, n]));

/** Every player cell under `scope`: [player id, the name shown, has a photo]. */
const cells = (page: Page, rows: string, link: string) =>
  page.locator(rows).evaluateAll(
    (els, link) =>
      els.map((r) => ({
        id: Number(r.getAttribute('data-player')),
        text: (r.querySelector(link) as HTMLElement | null)?.innerText.trim() ?? '',
        photo: !!r.querySelector('.headshot'),
      })),
    link,
  );

test('Averages (desktop): photo + full name in the three tabs and both tables', async ({ page }) => {
  await page.goto('/team/ATL?s=2026-27');
  await expect(page.getByTestId('pattern-chart')).toBeVisible();
  await page.waitForLoadState('networkidle');
  const all: { where: string; id: number; text: string; photo: boolean }[] = [];
  const take = async (where: string, rows: string, link: string) => {
    const got = await cells(page, rows, link);
    expect(got.length, where).toBeGreaterThan(0);
    all.push(...got.map((c) => ({ where, ...c })));
  };
  await take('Typical stints', '[data-testid=pattern-chart] [data-testid=player-row]', '.gc-name a');
  await take('Minutes & fouls', '[data-testid=avg-row]', '[data-testid=player-name] a');
  await take('Closers', '[data-testid=closers-row]', '[data-testid=player-name] a');
  await page.getByRole('button', { name: 'Heat map', exact: true }).click();
  await take('Heat map', '[data-testid=team-grid] [data-testid=player-row]', '.tp-player a');
  await page.getByRole('button', { name: 'Game by game', exact: true }).click();
  await take('Game by game', '[data-testid=game-by-game] [data-testid=player-row]', '.gc-name a');
  for (const c of all) {
    expect(c.text, `${c.where}: player ${c.id}`).toBe(FULL.get(c.id));
    expect(c.photo, `${c.where}: ${c.text} has a photo`).toBe(true);
  }
});

test('Averages tables: the avg rows carry the player id', async ({ page }) => {
  await page.goto('/team/ATL?s=2026-27');
  await expect(page.getByTestId('avg-row').first()).toHaveAttribute('data-player', /^\d+$/);
});

test.describe('browser set to Portuguese (Brazil)', () => {
  test.use({ locale: 'pt-BR' });
  test('Home\'s date box reads "Sun · Dec 13, 2026" and still opens the calendar field', async ({ page }) => {
    await page.goto('/?date=2026-12-13&s=2026-27');
    const day = page.getByTestId('dv-day');
    await expect(day).toHaveText(/Sun · Dec 13, 2026/);
    await expect(day).not.toHaveText(/13\/12\/2026/);
    // pressing the box asks the browser's date field for its calendar (the field keeps the chosen day)
    const opened = await page.getByTestId('dv-date').evaluate((el: HTMLInputElement) => {
      let n = 0;
      el.showPicker = () => void n++;
      (document.querySelector('[data-testid=dv-day]') as HTMLElement).click();
      return n;
    });
    expect(opened).toBe(1);
    await expect(page.getByTestId('dv-date')).toHaveValue('2026-12-13');
    await page.getByTestId('dv-date').fill('2026-12-12');
    await expect(page).toHaveURL(/date=2026-12-12/);
    await expect(day).toHaveText(/Sat · Dec 12, 2026/);
  });

  const PAGES = ['/', '/?date=2026-12-12&s=2026-27', '/game/0022600348?t=ATL&s=2026-27', '/q4/0022600348?t=ATL&s=2026-27', '/team/ATL?s=2026-27', '/player/ATL/1629638?s=2026-27', '/leaders?s=2026-27', '/fullq4?s=2026-27', '/help', '/games?t=ATL&s=2026-27'];
  for (const url of PAGES) {
    test(`no date written in numbers only: ${url}`, async ({ page }) => {
      await page.goto(url);
      await expect(page.getByTestId('header')).toBeVisible();
      await expect(page.getByText('Loading…')).toHaveCount(0, { timeout: 20_000 });
      await page.waitForLoadState('networkidle');
      const text = await page.evaluate(() => document.body.innerText + '\n' + [...document.querySelectorAll('[title]')].map((e) => e.getAttribute('title')).join('\n'));
      expect(text.match(/\b\d{1,2}\/\d{1,2}\/\d{2,4}\b|\b\d{4}-\d{2}-\d{2}\b/g) ?? []).toEqual([]);
    });
  }
});
