// RK-62 (private build): each page starts with its content; the sentences that explain it stand behind a "?".

import { test, expect } from '@playwright/test';
import { CURRENT, settle } from './helpers.ts';
import { explained } from '../src/app/explain.ts';
import { nothingMissing } from './notLoadedData.ts';
import { SENTENCES, TIDY_PAGES } from './tidy.ts';

for (const [name, path, row, tab] of TIDY_PAGES)
  test(`${name}: the first row starts within 300 px, no explaining sentence is on the page, every "?" says its words`, async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await nothingMissing(page);
    await page.goto(path);
    if (tab) await page.getByRole('button', { name: tab }).click();
    await page.locator(row).first().waitFor();
    await settle(page);
    // the page area = what is under the pinned header
    const from = await page.getByTestId('header').evaluate((h) => h.getBoundingClientRect().bottom);
    const at = (await page.locator(row).first().boundingBox())!.y - from;
    console.log(`first row of ${name}: ${Math.round(at)} px`);
    expect(at).toBeLessThanOrEqual(300);
    const text = (await page.locator('.page').innerText()).replace(/\s+/g, ' ');
    expect(SENTENCES.filter((s) => text.includes(s))).toEqual([]);
    const notes = page.locator('.page .help-q[role=note]:visible');
    for (let i = 0; i < (await notes.count()); i++) {
      const words = (await notes.nth(i).getAttribute('aria-label'))!;
      await notes.nth(i).scrollIntoViewIfNeeded();
      await page.mouse.move(3, 1070);
      await notes.nth(i).hover();
      const hint = page.getByTestId('hint');
      await expect(hint).toBeVisible();
      expect(await hint.textContent()).toBe(words); // (and no "Click:" line: it opens nothing)
    }
    await page.mouse.move(3, 1070);
    await page.screenshot({ path: `screenshots/rk62-${name.replace(/\W+/g, '-')}.png` });
  });

test('each moved line is in the "?" of its own thing', async ({ page }) => {
  await nothingMissing(page);
  const says = async (id: string, ...lines: (string | RegExp)[]) => {
    const words = await page.getByTestId(id).first().getAttribute('title');
    for (const l of lines) expect(words, id).toMatch(l);
  };
  await page.goto('/');
  await settle(page);
  await expect(page.locator('h1')).toHaveCount(1);
  await says('site-note', 'Who was on the court, and when');
  await says('dv-leaders-note', 'overtime never counts');
  await page.getByTestId('dv-key-q').hover();
  await expect(page.getByTestId('dv-key-five')).toContainText('On court at the end of regulation');
  await page.goto('/leaders?s=2025-26&w=10');
  await settle(page);
  await says('leaders-tip', 'per game played', 'players with at least 5 of the last 10');
  await expect(page.getByTestId('leaders-note')).toHaveText(/^4th quarter · each team's last 10 games · \d+ players · regular season games only\?$/);
  await expect(page.locator('.ld-filters').getByTestId('help-link')).toHaveAttribute('title', /^Garbage time left out: in the 4th quarter/);
  await page.goto('/leaders');
  await settle(page);
  await expect(page.getByTestId('leaders-note').getByTestId('help-link')).toHaveAttribute('title', /"Usually" = what he does per game.*"new" = fewer than/);
  await page.goto('/fullq4?s=2025-26&nb=1');
  await settle(page);
  await expect(page.getByTestId('fq-set')).toContainText('regular season');
  await expect(page.locator('.fq-board h2').getByTestId('help-link')).toHaveAttribute('title', /entire regulation 4th quarter[^]*are left out/);
  await page.goto('/q4rest?s=2025-26');
  await page.getByTestId('rr-row').first().waitFor();
  await says('rr-rule', 'sits down, comes back in the same quarter', 'Main players = ', 'Example: ');
  await says('rr-games-note', 'newest first');
  await page.goto('/team/ORL?s=2025-26');
  await page.getByTestId('averages-table').waitFor();
  await says('view-note', 'at least half of his games', 'not drawn', 'his minutes move around');
  await says('averages-note', 'fouls always count');
  await says('closers-note', 'at some point in the last');
});

test('a click on a "?" in a fold\'s name leaves the fold open', async ({ page }) => {
  await page.goto('/team/ORL?s=2025-26');
  await page.getByTestId('averages-note').click();
  await expect(page.getByTestId('averages-table')).toBeVisible();
});

test('"How to read this" has every one of them, word for word', async ({ page }) => {
  await page.goto('/help?sec=questions');
  await settle(page);
  const items = await page.getByTestId('help-questions').locator('li').allTextContents();
  expect(items).toEqual(explained(CURRENT).flatMap(([, lines]) => lines));
});
