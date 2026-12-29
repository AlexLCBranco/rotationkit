// The NBA's own feed (cdn.nba.com): its addresses and the headers it answers to, once. Used by the data job
// (http.ts, cache.ts) and by the live game's server function (RK-68, api/live.ts). No imports: the function stays small.

export const HEADERS: Record<string, string> = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
  Referer: 'https://www.nba.com/',
  Origin: 'https://www.nba.com',
  Accept: 'application/json, text/plain, */*',
  'Accept-Language': 'en-US,en;q=0.9',
};

export const boxscoreUrl = (id: string) => `https://cdn.nba.com/static/json/liveData/boxscore/boxscore_${id}.json`;
export const playbyplayUrl = (id: string) => `https://cdn.nba.com/static/json/liveData/playbyplay/playbyplay_${id}.json`;
