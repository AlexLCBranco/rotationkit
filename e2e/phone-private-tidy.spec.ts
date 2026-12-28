// RK-62 on the phone (private build): no sideways scroll, and a tap on a "?" says its words, also in a label or a fold's name.

import { test, expect } from '@playwright/test';
import { noSidewaysScroll, settle } from './helpers.ts';
import { nothingMissing } from './notLoadedData.ts';
import { SENTENCES, TIDY_PAGES } from './tidy.ts';

for (const [name, path, row] of TIDY_PAGES.filter(([, , , tab]) => !tab))
  test(`phone, ${name}: no explaining sentence on the page, every "?" says its words on a tap, no sideways scroll`, async ({ page }) => {
    await nothingMissing(page);
    await page.goto(path);
    await page.locator(name === 'Home' ? '[data-testid=dv-side]' : row).first().waitFor();
    await settle(page);
    const text = (await page.locator('.page').innerText()).replace(/\s+/g, ' ');
    expect(SENTENCES.filter((s) => text.includes(s))).toEqual([]);
    const notes = page.locator('.page .help-q[role=note]:visible');
    for (let i = 0; i < (await notes.count()); i++) {
      const at = page.url();
      const note = notes.nth(i);
      await note.evaluate((e) => e.scrollIntoView({ block: 'center' }));
      await page.waitForTimeout(100); // (scrolling closes an open one)
      await note.tap();
      await expect(page.getByTestId('tap-tip')).toHaveText((await note.getAttribute('aria-label'))!);
      await noSidewaysScroll(page, `${name}, "?" ${i + 1}`);
      expect(page.url()).toBe(at);
      await note.tap();
      await expect(page.getByTestId('tap-tip')).toHaveCount(0);
    }
    await noSidewaysScroll(page, name);
    await page.screenshot({ path: `screenshots/phone-rk62-${name.replace(/\W+/g, '-')}.png` });
  });

test('phone: a tap on the "?" of "Hide garbage time" does not flip the switch', async ({ page }) => {
  await page.goto('/leaders');
  await settle(page);
  const box = page.getByRole('checkbox', { name: /Hide garbage time/ });
  const before = await box.isChecked();
  await page.locator('.ld-filters .help-q').tap();
  await expect(page.getByTestId('tap-tip')).toContainText('Garbage time left out');
  expect(await box.isChecked()).toBe(before);
});
