// RK-72: shared by the specs that look at the quarters' blocks.

import { expect, type Page } from '@playwright/test';
import { QUARTER_GAPS, QuarterScale } from '../src/domain/quarterScale.ts';

/** Where a moment stands on a chart this wide (a computer). */
export const xIn = (width: number, t: number, periods = 4) => new QuarterScale(periods, QUARTER_GAPS.desktop, 0, width).x(t);

/** In every one of these rows: each block exactly under its quarter's name, a gap after each, the halftime gap the widest. */
export async function blocksUnderNames(page: Page, names: string, rows: string) {
  await expect(page.locator(rows).first()).toBeVisible();
  const edges = (sel: string) => page.locator(sel).evaluateAll((els) => els.map((e) => [e.getBoundingClientRect().left, e.getBoundingClientRect().right] as const));
  const heads = (await edges(names)).slice(0, 4);
  expect(heads).toHaveLength(4);
  const n = Math.min(4, await page.locator(rows).count());
  for (let i = 0; i < n; i++) {
    const blocks = await page.locator(rows).nth(i).locator('[data-testid=quarter-block]').evaluateAll((els) => els.slice(0, 4).map((e) => [e.getBoundingClientRect().left, e.getBoundingClientRect().right] as const));
    expect(blocks).toHaveLength(4);
    blocks.forEach((b, q) => {
      expect(Math.abs(b[0] - heads[q]![0]), `row ${i}, Q${q + 1}: left`).toBeLessThanOrEqual(0.5);
      expect(Math.abs(b[1] - heads[q]![1]), `row ${i}, Q${q + 1}: right`).toBeLessThanOrEqual(0.5);
    });
    const gaps = [0, 1, 2].map((q) => blocks[q + 1]![0] - blocks[q]![1]);
    expect(gaps[0]).toBeGreaterThanOrEqual(2.5);
    expect(gaps[1]).toBeGreaterThan(gaps[0]! + 1);
    expect(gaps[2]).toBeCloseTo(gaps[0]!, 0);
  }
}

/** Every chart that draws games across their quarters: [name, address, the quarters' names, the rows, a button to press first]. */
export const CHARTS: [string, string, string, string, string?][] = [
  ['player', '/player/IND/1630174?s=2025-26', '[data-testid=player-grid] .axis-labels span', '[data-testid=game-row] .track'],
  ['game', '/game/0022500020?t=IND&s=2025-26', '[data-testid=game-team]:first-of-type .gc-qname', '[data-testid=gc-player-row] .gc-track'],
  ['averages', '/team/IND?s=2025-26', '[data-testid=pattern-chart] .gc-qname', '[data-testid=pattern-chart] [data-testid=player-row] .gc-track'],
  ['game-by-game', '/team/IND?s=2025-26', '[data-testid=game-by-game] .gc-qname', '[data-testid=gbg-strip] .gc-track', 'Game by game'],
];
