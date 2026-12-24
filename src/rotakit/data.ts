// RK-48: what the whiteboard's pickers and widgets ask for. Nothing is fetched until one of these is called.

import { useEffect, useRef, useState } from 'react';
import { loadIndex, loadPlayers, loadSchedule, loadSeasons, refreshData as forget } from '../app/data.ts';
import { missingGames } from '../app/notLoaded.ts';
import { searchPlayers as search, type SearchHit } from '../domain/players.ts';

/** Our seasons, oldest first. */
export const seasonList = async () => (await loadSeasons()).map((s) => s.season).sort();
export const newestSeason = async () => (await seasonList()).at(-1)!;

/** Players by name, as the site's own search: this season's first; `teams` = his teams, the latest last. */
export async function searchPlayers(query: string, limit?: number): Promise<SearchHit[]> {
  const seasons = await seasonList();
  const lists = Object.fromEntries(await Promise.all(seasons.map(async (s) => [s, await loadPlayers(s)] as const)));
  return search(lists, query, seasons.at(-1)!, limit);
}

export interface TeamGame {
  id: string;
  date: string;
  home: string;
  away: string;
  /** Final score; null while the game is not in our data. */
  score: { home: number; away: number } | null;
  /** False: played, but its data is not here yet (RK-47). */
  loaded: boolean;
}

/** A team's played games of a season (the newest one unless given), newest first. */
export async function teamGames(team: string, season?: string): Promise<TeamGame[]> {
  const s = season ?? (await newestSeason());
  const [index, schedule] = await Promise.all([loadIndex(s), loadSchedule(s).catch(() => [])]);
  return [
    ...index.filter((e) => e.home === team || e.away === team).map((e) => ({ id: e.id, date: e.date, home: e.home, away: e.away, score: { home: e.hs, away: e.as }, loaded: true })),
    ...missingGames(schedule, new Set(index.map((e) => e.id)), team).map((e) => ({ id: e.id, date: e.date, home: e.home, away: e.away, score: null, loaded: false })),
  ].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
}

const widgets = new Set<() => void>();
/** The widgets on the page read their data again; each keeps its drawing until the new one is there. */
export function refreshData() {
  forget();
  widgets.forEach((f) => f());
}

/** loading: nothing to draw yet · ready · old: the last reading failed, the one before is drawn · failed: nothing to draw. */
export type KitData<T> = { state: 'loading' | 'failed'; value: null } | { state: 'ready' | 'old'; value: T };

/** A widget's data. While the same thing is read again, the last answer stays. */
export function useKitData<T>(load: () => Promise<T>, deps: unknown[]): KitData<T> {
  const key = JSON.stringify(deps);
  const [turn, setTurn] = useState(0);
  const [got, setGot] = useState<{ key: string; data: KitData<T> } | null>(null);
  const loader = useRef(load);
  loader.current = load;
  useEffect(() => {
    const again = () => setTurn((n) => n + 1);
    widgets.add(again);
    return () => void widgets.delete(again);
  }, []);
  useEffect(() => {
    let live = true;
    loader.current().then(
      (value) => live && setGot({ key, data: { state: 'ready', value } }),
      () => live && setGot((was) => (was?.key === key && was.data.value !== null ? { key, data: { state: 'old', value: was.data.value } } : { key, data: { state: 'failed', value: null } })),
    );
    return () => void (live = false);
  }, [key, turn]);
  return got?.key === key ? got.data : { state: 'loading', value: null };
}
