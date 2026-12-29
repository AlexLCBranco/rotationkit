// Browser-side loading of committed JSON (served at /data). Everything is memoized per session.

import { BASE, IN_KIT } from './kit.ts';
import { IS_PRIVATE } from './site.ts';
import type { Game, GameIndexEntry, ScheduleEntry } from '../domain/types.ts';
import { appearancesFromFile, buildAppearances, type AppearanceIndex } from '../domain/availability.ts';

export interface SeasonInfo {
  season: string;
  games: number;
  /** RK-13: the season has postseason games (play-in or playoffs) in the data. */
  post?: true;
}

// Seasons with postseason games, known as soon as seasons.json is in (before any page renders), so the
// "Regular season | Postseason" chip never pops in later.
const postSeasons = new Set<string>();
export const seasonHasPostseason = (season: string) => postSeasons.has(season);

const memo = new Map<string, Promise<unknown>>();
// RK-48: after refreshData the browser asks the site whether each file changed, instead of using its own copy.
let cache: RequestCache = 'default';
/** RK-48 (the whiteboard's widgets, which stay open for days): forget every answer; the next reads are fresh. */
export function refreshData() {
  memo.clear();
  cache = 'no-cache';
  version++;
  for (const f of listeners) f();
}
/** RK-68: goes up with every refreshData, so a page that is open reads its files again. */
let version = 0;
const listeners = new Set<() => void>();
export const dataVersion = {
  get: () => version,
  subscribe: (f: () => void) => {
    listeners.add(f);
    return () => void listeners.delete(f);
  },
};
function get<T>(path: string): Promise<T> {
  if (!memo.has(path)) {
    memo.set(
      path,
      fetch(`${BASE}/data/${path}`, { cache }).then((r) => {
        if (!r.ok) throw new Error(`${path}: HTTP ${r.status}`);
        return r.json();
      }).then((v: unknown) => (IS_PRIVATE && !IN_KIT && read.push(v), v)),
    );
    // RK-48: a widget drawn again later tries a failed file again
    if (IN_KIT) memo.get(path)!.catch(() => memo.delete(path));
  }
  return memo.get(path) as Promise<T>;
}

export const loadSeasons = () =>
  get<SeasonInfo[]>('seasons.json').then((list) => {
    for (const s of list) if (s.post) postSeasons.add(s.season);
    return list;
  });
export const loadIndex = (season: string) => get<GameIndexEntry[]>(`${season}/index.json`);
/** Schedule of a season incl. unplayed games (only for seasons the feed was cached for). */
export const loadQuarters = (season: string) => get<import('../domain/leaders.ts').QuartersFile>(`${season}/quarters.json`);
export const loadSchedule = (season: string) => get<ScheduleEntry[]>(`${season}/schedule.json`);
export const loadGame = (season: string, id: string) => get<Game>(`${season}/games/${id}.json`);
/** Player index for the header search (generated at build time, src/domain/players.ts). */
export const loadPlayers = (season: string) => get<import('../domain/players.ts').PlayerIndexEntry[]>(`${season}/players.json`);
/** RK-58 (private site): every player's last game (generated at build time, src/domain/lastGames.ts). */
export const loadLastGames = (season: string) => get<import('../domain/lastGames.ts').LastGame[]>(`${season}/last.json`);
/** RK-34: the "rest and return" season file (generated at build time, src/domain/restReturn.ts). */
export const loadRestReturn = (season: string) => get<import('../domain/restReturn.ts').RRFile>(`${season}/q4rest.json`);

/** Season-wide appearances (every box-score listing, all teams): traded players' teams and the with/without rule. */
export async function loadSeasonAppearances(season: string): Promise<AppearanceIndex> {
  const [file, index] = await Promise.all([get<Record<string, [string, string][]>>(`${season}/appearances.json`), loadIndex(season)]);
  return appearancesFromFile(file, new Map(index.map((e) => [e.id, e.date])));
}

/**
 * All games of a team in a season, oldest first: ONE request for the team-season bundle (data/<season>/teams/<TEAM>.json,
 * generated at build time from the game files, scripts/lib/generated.ts). Single-game screens keep loading single files.
 */
export async function loadTeamGames(season: string, team: string): Promise<Game[]> {
  return get<Game[]>(`${season}/teams/${team}.json`);
}

/**
 * Appearance index for the with/without rule. Only needed when a game has no official inactive list;
 * then the season-wide file is loaded (a traded player's appearances for other teams matter).
 */
export async function appearanceIndex(season: string, games: Game[]): Promise<AppearanceIndex> {
  if (games.every((g) => g.inactive)) return buildAppearances(games);
  return loadSeasonAppearances(season);
}

// RK-56 (private site): full names for the hint box ("go to Bam Adebayo's page"), from the files already read; nothing
// is loaded for it, and nothing is looked through before the first hint asks.
const read: unknown[] = [];
const names = new Map<number, string>();
type Named = { id?: unknown; name?: unknown };
export function nameOf(id: number): string | undefined {
  for (const v of read.splice(0))
    for (const x of Array.isArray(v) ? (v as unknown[]) : [v]) {
      if (Array.isArray(x)) {
        if (typeof x[0] === 'number' && typeof x[1] === 'string') names.set(x[0], x[1]); // the players' index
        continue;
      }
      const { players, inactive } = x as { players?: Named[]; inactive?: Named[] };
      for (const p of [x as Named, ...(Array.isArray(players) ? players : []), ...(Array.isArray(inactive) ? inactive : [])])
        if (typeof p?.id === 'number' && typeof p.name === 'string') names.set(p.id, p.name);
    }
  return names.get(id);
}
