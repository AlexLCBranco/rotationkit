import { existsSync } from 'node:fs';
import { defineConfig, devices } from '@playwright/test';

// Claude Code cloud sessions ship one Chromium build at this path (the version Playwright downloads is not
// installable there); use it when present so `npm run e2e` works before pushing. CI installs its own and skips this.
// RK_CHROMIUM=<path> runs another build instead, e.g. the Chromium CI uses (see docs/DECISIONS.md, 2026-12-15).
const SESSION_CHROMIUM = process.env.RK_CHROMIUM ?? '/opt/pw-browsers/chromium';
const PRIVATE_URL = 'http://localhost:4174';
const launchOptions = existsSync(SESSION_CHROMIUM) ? { executablePath: SESSION_CHROMIUM } : {};

// Runs against the production build served by `vite preview` (same files Vercel serves): the public build (dist/,
// `npm run build`) on :4173, and RK-40's private build (dist-private/, built here) on :4174.
// Which specs run on which build: e2e/sites*.spec.ts on both; e2e/private*.spec.ts (desktop) and
// e2e/phone-private*.spec.ts (phone) on the private build only; every other spec on the public build only.
export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  fullyParallel: false,
  workers: 2,
  // On GitHub's shared runners the timing tests (click under 100 ms, layout shift) are noisy: one retry there.
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: { baseURL: 'http://localhost:4173', trace: 'off' },
  webServer: [
    { command: 'npm run preview', url: 'http://localhost:4173', reuseExistingServer: true, timeout: 60_000 },
    { command: 'npm run build:private && npx vite preview --outDir dist-private --port 4174 --strictPort', url: 'http://localhost:4174', reuseExistingServer: true, timeout: 240_000 },
  ],
  projects: [
    // Desktop (1280 × 900): every spec except the phone ones.
    { name: 'desktop', testIgnore: [/phone.*\.spec\.ts$/, /private.*\.spec\.ts$/], use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 900 }, launchOptions } },
    // Phone (RK-4): Pixel 7 with touch at 390 × 844, the phone specs (e2e/phone*.spec.ts).
    { name: 'phone', testMatch: /phone.*\.spec\.ts$/, testIgnore: /private.*\.spec\.ts$/, use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 }, launchOptions } },
    // RK-40: the private build, desktop and phone. RK-48: the whiteboard's page (a stand-in at its own https address)
    // reads the kit from localhost, which Chrome would ask the user about.
    { name: 'private-desktop', testMatch: [/[\\/]sites.*\.spec\.ts$/, /[\\/]private.*\.spec\.ts$/], use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 900 }, baseURL: PRIVATE_URL, launchOptions: { ...launchOptions, args: ['--disable-features=LocalNetworkAccessChecks'] } } },
    { name: 'private-phone', testMatch: [/phone-sites.*\.spec\.ts$/, /phone-private.*\.spec\.ts$/], use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 }, baseURL: PRIVATE_URL, launchOptions } },
  ],
});
