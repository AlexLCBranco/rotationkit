// RK-40: one codebase, two builds. This spec runs on both: the public build (project desktop, :4173) and the private
// build (project private-desktop, :4174, VITE_SITE=private). Public: no private-only thing on any page. Private: the
// "Private copy" mark in the footer and the calendarkit link on a game's score line; RK-41's "Box score ↗" buttons
// on the private build only.

import { test, expect } from '@playwright/test';
import { existsSync } from 'node:fs';
import { settle } from './helpers.ts';

const isPrivate = () => test.info().project.name.startsWith('private');

const PAGES: [string, string][] = [
  ['Home', '/'],
  ['a game', '/game/0022600092?t=POR'],
  ['a team', '/team/ORL?s=2025-26'],
  ['a player', '/player/ORL/1631094?s=2025-26'],
  ["a player's Game by game list", '/player/SAS/1642264?s=2026-27&p=1628368,1642844&m=without'],
];

for (const [name, path] of PAGES)
  test(`${name}: private-only things only on the private build`, async ({ page }) => {
    await page.goto(path);
    await settle(page);
    await expect(page.getByTestId('footer')).toBeVisible();
    const html = () => page.evaluate(() => document.body.innerHTML);
    if (isPrivate()) {
      await expect(page.getByTestId('private-copy')).toHaveText('Private copy');
      if (name === 'a game') await expect(page.getByTestId('link-calendarkit')).toHaveCount(1);
      if (name !== 'a team') await expect(page.getByTestId('box-score').first()).toBeVisible();
    } else {
      await expect(page.getByTestId('private-copy')).toHaveCount(0);
      await expect(page.getByTestId('link-calendarkit')).toHaveCount(0);
      await expect(page.getByTestId('box-score')).toHaveCount(0);
      expect(await html()).not.toContain('Private copy');
      expect(await html()).not.toMatch(/gauntlet-home|calendarkit|hoops\s*junkie/i);
    }
  });

test("RK-48: the whiteboard's widget kit is only in the private build", async ({ request }) => {
  const dir = isPrivate() ? 'dist-private' : 'dist';
  expect(existsSync(`${dir}/index.html`)).toBe(true);
  expect(existsSync(`${dir}/rotakit`)).toBe(isPrivate());
  const type = (await request.get('/rotakit/manifest.json')).headers()['content-type'];
  if (isPrivate()) expect(type).toContain('json');
  else expect(type ?? '').not.toContain('json');
  // the public build answers no other site at all
  const allow = (await request.get('/data/seasons.json', { headers: { origin: 'https://gauntlet-home.vercel.app' } })).headers()['access-control-allow-origin'];
  expect(allow).toBe(isPrivate() ? 'https://gauntlet-home.vercel.app' : undefined);
});
