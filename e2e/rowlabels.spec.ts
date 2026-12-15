// RK-23: the page rows' labels say what they are: SEASON (not WHAT) and VIEW (not HOW).

import { expect, test } from '@playwright/test';
import { ROW_PAGES, settle } from './helpers.ts';


for (const [name, url, view] of ROW_PAGES) {
  test(`${name}: row labels read SEASON${view ? ' and VIEW' : ''}, never WHAT or HOW`, async ({ page }) => {
    await page.goto(url);
    await settle(page);
    const labels = page.getByTestId('page-rows').locator('.rk-prow-label');
    await expect(labels.first()).toBeVisible();
    const shown = await labels.evaluateAll((els) => els.map((e) => (e as HTMLElement).innerText.trim()));
    expect(shown).toContain('SEASON');
    if (view) expect(shown).toContain('VIEW');
    expect(shown).not.toContain('WHAT');
    expect(shown).not.toContain('HOW');
    await expect(page.getByTestId('page-rows').getByText(/^(what|how)$/i)).toHaveCount(0);
  });
}
