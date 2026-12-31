// RK-68: a game being played has no live screen, and nothing asks for live data.

import { test } from '@playwright/test';
import { noLiveGame } from './gameOn.ts';

test('a game being played waits for the data job: no LIVE, no live request', async ({ page }) => {
  await noLiveGame(page, 'rk68-nolive-phone');
});
