// RK-23 on a phone: SEASON and VIEW, never WHAT or HOW.

import { expect, test } from '@playwright/test';
import { ROW_PAGES, settle } from './helpers.ts';

for (const [name, url, view] of ROW_PAGES) {
  test(`phone ${name}: row labels read SEASON${view ? ' and VIEW' : ''}, never WHAT or HOW`, async ({ page }) => {
    await page.goto(url);
    await settle(page);
    const shown = await page.getByTestId('page-rows').locator('.rk-prow-label').evaluateAll((els) => els.map((e) => (e as HTMLElement).innerText.trim()));
    expect(shown).toContain('SEASON');
    if (view) expect(shown).toContain('VIEW');
    expect(shown).not.toContain('WHAT');
    expect(shown).not.toContain('HOW');
  });
}
