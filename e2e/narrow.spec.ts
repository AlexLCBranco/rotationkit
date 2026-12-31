// RK-71: every page of the public site at every window size, from a small phone to a very wide monitor (docs/NARROW.md):
// the page never goes sideways, no text is over other text or cut, every control can be reached.

import { test } from '@playwright/test';
import { neverGone, panels, SHARED, walk, WITH_SCROLL_BAR, type Size } from './narrow.ts';

const SIZES: Size[] = [360, 390, 430, 600, 768, 1024, 1280, 1366, 1536, 1920, 2560].flatMap((w): Size[] => [[w, 640], [w, 870]]);

test.use({ launchOptions: WITH_SCROLL_BAR });

for (const p of SHARED)
  test(`fits every window: ${p[0]}`, async ({ page }) => {
    test.setTimeout(150_000);
    await walk(page, p, SIZES);
  });

test('what opens over a page fits every window', async ({ page }) => {
  test.setTimeout(150_000);
  await panels(page, SIZES.filter(([, h]) => h === 640));
});

test('names, minutes, scores and readable bars at every width', async ({ page }) => {
  test.setTimeout(150_000);
  await neverGone(page, SIZES.filter(([, h]) => h === 870));
});
