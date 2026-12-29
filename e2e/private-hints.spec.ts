// RK-56 (private build): pointing at anything says what a click does. The guard walks each page: everything with a click
// handler, an address or role=button has a hint that ends in "Click: …" and the pointer hand; what does nothing has neither.

import { test, expect, type Page } from '@playwright/test';
import { build } from 'esbuild';
import { settle } from './helpers.ts';

const GAME = '0022600092';
const PLAYER = '/player/MIA/1628389?s=2026-27';
const hint = (page: Page) => page.getByTestId('hint');
const lastLine = async (page: Page) => (await hint(page).innerText()).split('\n').at(-1);

let rule = '';
test.beforeAll(async () => {
  // the same rule the site ships
  const r = await build({ entryPoints: ['src/app/hints.ts'], bundle: true, write: false, format: 'iife', globalName: 'RK_HINTS', define: { __VITE_SITE__: '"private"', 'import.meta.url': '"http://localhost/"' } });
  rule = r.outputFiles[0]!.text;
});

/** Everything on the page that breaks the rule, in words. */
async function broken(page: Page): Promise<{ bad: string[]; seen: number }> {
  await page.addScriptTag({ content: rule });
  return page.evaluate(() => {
    const { hintOf, hintText } = (window as unknown as { RK_HINTS: typeof import('../src/app/hints.ts') }).RK_HINTS;
    // One handler for many things inside it (each of those is checked itself).
    const SHARED = '.sq-row, .side-main, .pv-marks, .gc-content, .q4-content';
    // Form controls whose label says it: switches, the date box, text boxes.
    const FORM = 'input, select, textarea, label, label *';
    const onlyStops = (f: unknown) => /^\(?\w*\)?\s*=>\s*\(?\w+\.stopPropagation\(\)\)?$/.test(String(f));
    const handler = (el: Element) => {
      const key = Object.keys(el).find((k) => k.startsWith('__reactProps$'));
      const p = key ? (el as unknown as Record<string, { onClick?: unknown; onClickCapture?: unknown }>)[key]! : {};
      return [p.onClick, p.onClickCapture].some((f) => f && !onlyStops(f));
    };
    const bad = new Set<string>();
    // The example picture on "How to read this": bars that do nothing and have no hand.
    const EXAMPLE = '.help-page .bar:not([data-click])';
    let seen = 0;
    for (const el of document.querySelectorAll('body *')) {
      if (!el.getClientRects().length && getComputedStyle(el).display !== 'contents') continue;
      if (el.closest('[data-own-pop]') || el.matches(FORM)) continue;
      const h = hintOf(el);
      const hand = getComputedStyle(el).cursor === 'pointer';
      const name = `${el.tagName.toLowerCase()}.${el.getAttribute('class') ?? ''} [${el.getAttribute('data-testid') ?? ''}] "${(el.textContent ?? '').trim().slice(0, 40)}"`;
      if (hand && !h?.click) bad.add(`hand but no click line: ${name}`);
      if (el.matches(SHARED) || (!hand && el.matches(EXAMPLE)) || !(el.matches('[href], button, summary, [role=button], [role=link]') || handler(el))) continue;
      seen++;
      if (h?.click && h.by === el) {
        if (!/^Click: \S/.test(hintText(h).split('\n').at(-1)!)) bad.add(`last line: ${name}`);
        if (!hand && !el.matches('.row')) bad.add(`no hand: ${name}`);
      } else if (!(el as HTMLButtonElement).disabled && hand) bad.add(`no click line: ${name}`);
      else if (!(el as HTMLButtonElement).disabled && !el.matches('[aria-pressed=true], [aria-selected=true], [aria-checked=true], [aria-current], .sorted > button')) bad.add(`does something but says nothing: ${name}`);
    }
    return { bad: [...bad], seen };
  });
}

const PAGES: [string, string, string][] = [
  ['Home', '/', '[data-testid=dv-side]'],
  ['a game', `/game/${GAME}?t=POR`, '[data-testid=gc-player-row]'],
  ['its 4th quarter', `/q4/${GAME}?t=POR`, '[data-testid=q4-row]'],
  ['a player', PLAYER, '[data-testid=game-row]'],
  ['a comparison', `${PLAYER}&cmp=MIA-1630558`, '[data-half="2"] [data-testid=compare-row]'],
  ['one game against the usual', `${PLAYER}&cmp=game`, '[data-half="2"] [data-testid=compare-usual]'],
  ['a team', '/team/MIA?s=2026-27', '[data-testid=averages-table]'],
  ['Leaders, last night', '/leaders', '[data-testid=night-row]'],
  ['Leaders, the season', '/leaders?w=season', '[data-testid=leaders-row]'],
  ['Full Q4', '/fullq4', 'table'],
  ['rest and return', '/q4rest', '[data-testid=rr-row]'],
  ['How to read this', '/help', '#help-usg'],
];
for (const [name, path, ready] of PAGES)
  test(`every clickable thing on ${name} says what a click does`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.goto(path);
    await page.locator(ready).first().waitFor({ state: 'attached' });
    await settle(page);
    const { bad, seen } = await broken(page);
    expect(bad).toEqual([]);
    expect(seen).toBeGreaterThan(10);
  });

test('also in what opens: menus, lists, settings, the search', async ({ page }) => {
  await page.goto(`/game/${GAME}?t=POR`);
  await page.getByTestId('gc-player-row').first().waitFor();
  for (const id of ['crumb-btn', 'readout-settings', 'team-picker-button', 'go-anywhere']) {
    await page.locator(`[data-testid=${id}]:not(:disabled):visible`).first().click();
    await page.waitForTimeout(150);
    expect((await broken(page)).bad, id).toEqual([]);
    await page.keyboard.press('Escape');
    await page.mouse.click(700, 5);
  }
  await page.goto('/team/MIA?s=2026-27');
  await page.getByTestId('player-row').first().waitFor();
  for (const view of ['Heat map', 'Game by game']) {
    await page.getByRole('button', { name: view }).click();
    await page.waitForTimeout(200);
    expect((await broken(page)).bad, view).toEqual([]);
  }
});

test('a game date: the hint comes after a moment, beside the pointer, and goes', async ({ page }) => {
  await page.goto(PLAYER);
  const date = page.getByTestId('game-row').nth(3).locator('.pv-when a.link').first();
  await date.waitFor();
  await settle(page);
  const before = await page.evaluate(() => [document.documentElement.scrollHeight, document.body.innerText.length]);
  const b = (await date.boundingBox())!;
  const at = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  await page.mouse.move(at.x, at.y);
  expect(await hint(page).count()).toBe(0);
  await expect(hint(page)).toBeVisible();
  expect(await lastLine(page)).toBe("Click: open this game's rotation chart");
  const p = (await hint(page).boundingBox())!;
  expect(p.y).toBeGreaterThan(at.y);
  expect(p.y - at.y).toBeLessThan(30);
  await page.screenshot({ path: 'screenshots/rk56-date.png' });
  await page.mouse.move(5, 895);
  await expect(hint(page)).toHaveCount(0);
  expect(await page.evaluate(() => [document.documentElement.scrollHeight, document.body.innerText.length])).toEqual(before);
});

test('never off the screen or under the pointer; the browser shows no second one; a click puts it away', async ({ page }) => {
  await page.goto(PLAYER);
  await page.getByTestId('game-row').first().waitFor();
  await settle(page);
  const all = page.locator('[data-testid=go-anywhere], [data-testid=footer-help], [data-testid=report-link], [data-testid=tab-leaders], [data-testid=box-score]:visible, .brand');
  const n = await all.count();
  for (const i of [...new Set([0, 1, 2, 3, n - 2, n - 1])]) {
    const el = all.nth(i);
    await el.scrollIntoViewIfNeeded();
    await page.mouse.move(3, 300);
    const b = (await el.boundingBox())!;
    const at = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
    await page.mouse.move(at.x, at.y);
    await expect(hint(page)).toBeVisible();
    const p = (await hint(page).boundingBox())!;
    expect(p.x).toBeGreaterThanOrEqual(0);
    expect(p.x + p.width).toBeLessThanOrEqual(1280);
    expect(p.y).toBeGreaterThanOrEqual(0);
    expect(p.y + p.height).toBeLessThanOrEqual(900);
    expect(at.x >= p.x && at.x <= p.x + p.width && at.y >= p.y && at.y <= p.y + p.height).toBe(false);
    expect(await el.evaluate((e) => !!e.closest('[title]'))).toBe(false);
  }
  const go = page.getByTestId('go-anywhere');
  await page.mouse.move(3, 300);
  expect(await go.getAttribute('title')).toContain('Go anywhere'); // given back
  await go.hover();
  await expect(hint(page)).toBeVisible();
  await page.mouse.down();
  await expect(hint(page)).toHaveCount(0);
  await page.mouse.up();
});

test('names, squares, chips and outside links in the spec\'s words', async ({ page }) => {
  await page.goto(PLAYER);
  await page.getByTestId('game-row').first().waitFor();
  await settle(page);
  const says = async (sel: string, last: string | RegExp) => {
    await page.mouse.move(3, 300);
    await page.locator(sel).first().hover();
    await expect(hint(page)).toBeVisible();
    expect(await lastLine(page)).toMatch(last);
  };
  await says('[data-testid=game-row] [data-testid=box-score]', /^Click: open the box score on Hoops Junkie in a new tab$/);
  await says('[data-testid=game-square]:not(:disabled)', /^Click: scroll to this game below$/);
  await says('[data-testid=pattern-line]', /^Click: show only (this game|these \d+ games)$/);
  await says('[data-testid=roster] [data-testid=player-link]', /^Click: go to \S+ .+'s page$/);
  // what does nothing says nothing about a click
  await page.mouse.move(3, 300);
  await page.getByTestId('squares-note').hover();
  await expect(hint(page)).toBeVisible();
  await expect(page.getByTestId('hint-click')).toHaveCount(0);
  await page.goto('/team/MIA?s=2026-27');
  await page.getByTestId('averages-table').waitFor();
  await says('[data-testid=averages-table] th:has-text("PF") button', /^Click: sort by fouls$/);
});

test('one pop-up over a bar, ending with the click; the click opens that game', async ({ page }) => {
  await page.goto(PLAYER);
  const row = page.getByTestId('game-row').nth(2);
  const bar = row.getByTestId('pl-stint').first();
  await bar.waitFor();
  await settle(page);
  await bar.hover();
  const pop = page.getByTestId('readout');
  await expect(pop).toBeVisible();
  expect((await pop.innerText()).split('\n').at(-1)).toBe("Click: open this game's rotation chart");
  await page.waitForTimeout(600);
  await expect(hint(page)).toHaveCount(0);
  await expect(page.locator('.stint-pop, .hint-box, .tap-tip')).toHaveCount(1);
  await page.screenshot({ path: 'screenshots/rk56-bar.png' });
  const id = await row.getAttribute('data-game');
  await bar.click();
  await expect(page).toHaveURL(new RegExp(`/game/${id}`));
});

test('the charts\' own readouts end with the click too, and are the only pop-up', async ({ page }) => {
  const one = async (tip: string, line: RegExp) => {
    await expect(page.locator(tip).getByTestId('hint-click')).toHaveText(line);
    await page.waitForTimeout(500);
    await expect(page.locator('.gc-tip, .hint-box')).toHaveCount(1);
  };
  await page.goto(`/game/${GAME}?t=POR`);
  await page.getByTestId('stint').first().waitFor();
  await settle(page);
  await page.getByTestId('stint').first().hover();
  await one('[data-testid=chart-tip]', /^Click: keep the line here$/);
  await page.getByTestId('foul-tick').first().hover();
  await one('[data-testid=chart-tip]', /^Click: keep the line here$/);
  await page.getByTestId('foul-tick').first().click();
  await expect(page.locator('[data-testid=chart-tip]').getByTestId('hint-click')).toHaveText('Click: let the line go');
  await page.getByTestId('gc-player-row').first().getByTestId('player-link').hover();
  await expect(hint(page)).toBeVisible();
  await expect(page.locator('.gc-tip, .hint-box')).toHaveCount(1);
  await page.setViewportSize({ width: 1900, height: 950 }); // (room for the chart beside the list and the story)
  await page.goto(`/q4/${GAME}?t=POR`);
  await page.getByTestId('q4-stint').first().waitFor();
  await settle(page);
  await page.locator('[data-testid=q4-row] .q4-track').first().hover();
  await one('[data-testid=q4-cursor-card]', /^Click: keep the line here$/);
  await page.goto('/team/MIA?s=2026-27');
  await page.getByTestId('typical-stint').first().waitFor();
  await settle(page);
  await page.getByTestId('typical-stint').first().hover();
  await one('[data-testid=pattern-tip]', /^Click: keep his last games on the right$/);
});
