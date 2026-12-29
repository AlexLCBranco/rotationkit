// RK-68 (private site only): what GET /api/live?game=<NBA game id> answers: that one game's stints so far, read from the
// NBA's feed at that moment and rebuilt by the finished games' own code (src/domain/live.ts). api/live.ts runs this on
// Vercel; vite.config.ts serves the same answer on this computer.

import { liveAnswer } from '../../src/domain/live.ts';
import type { LiveAnswer } from '../../src/domain/liveWords.ts';
import { isPrivateSite } from '../../src/app/site.ts';
import type { RawBoxscore, RawPlayByPlay } from '../../src/domain/raw.ts';
import { boxscoreUrl, HEADERS, playbyplayUrl } from './nbaFeed.ts';

/** How long Vercel hands the same answer to every open tab before asking the NBA again (a page asks once a minute). */
const SHARED_SECONDS = 20;
const TIMEOUT_MS = 8_000;

const say = (body: LiveAnswer | { error: string }, status = 200, shared = 0) =>
  Response.json(body, { status, headers: { 'Cache-Control': shared ? `public, max-age=0, s-maxage=${shared}` : 'no-store' } });

export async function liveResponse(request: Request, /** the build's VITE_SITE */ site: string | undefined, ask: typeof fetch = fetch): Promise<Response> {
  if (!isPrivateSite(site)) return say({ error: 'not found' }, 404);
  const id = new URL(request.url).searchParams.get('game') ?? '';
  if (!/^00[2456]\d{7}$/.test(id)) return say({ error: 'game=<10-digit NBA game id>' }, 400);
  const read = async (url: string) => {
    const r = await ask(url, { headers: HEADERS, signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!r.ok) throw new Error(`the NBA's feed answered HTTP ${r.status}`);
    return r.json() as Promise<unknown>;
  };
  try {
    // (before the first play there is a box score but no play-by-play yet)
    const [box, pbp] = await Promise.allSettled([read(boxscoreUrl(id)), read(playbyplayUrl(id))]);
    if (box.status === 'rejected') throw box.reason;
    const boxscore = box.value as RawBoxscore;
    if (boxscore.game.gameStatus > 1 && pbp.status === 'rejected') throw pbp.reason;
    const a = liveAnswer(boxscore, pbp.status === 'fulfilled' ? (pbp.value as RawPlayByPlay) : null);
    return say(a, 200, SHARED_SECONDS);
  } catch (e) {
    return say({ error: e instanceof Error ? e.message : String(e) }, 502);
  }
}
