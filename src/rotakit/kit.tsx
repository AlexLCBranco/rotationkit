// RK-48 (private site only): the "rotakit": three of this site's views as live widgets for the gauntlet whiteboard, drawn
// by the site's own components, so a redesign here reaches the whiteboard with this site's deploy.
// scripts/build-rotakit.ts builds it into <build>/rotakit/ next to the site; what differs from the site is in
// src/app/kit.ts. React comes from the whiteboard's page (globalThis.__rotakitHost).

import { useRef, type CSSProperties, type ReactNode } from 'react';
import { loadGame, loadIndex, loadPlayers, loadSchedule } from '../app/data.ts';
import { ROTAKIT_ROOT } from '../app/kit.ts';
import { wholeChartWidth } from '../components/GameChart.tsx';
import { TapTips } from '../components/TapTips.tsx';
import { loadPlayerGames } from '../components/PlayerGames.tsx';
import type { Filters } from '../domain/patterns.ts';
import { seasonOf } from '../domain/season.ts';
import { GameBlock, NoGame, PlayerBlock, TeamFirstChange } from './blocks.tsx';
import { newestSeason, seasonList, useKitData, type KitData } from './data.ts';

export { ROTAKIT_API } from './api.ts';
export { ROTAKIT_ROOT };
export { TEAMS } from '../data/teams.ts';
export { refreshData, searchPlayers, teamGames, type TeamGame } from './data.ts';

/** Which games, as the page's own filters. Only `range` is always asked for. */
export interface Games {
  /** His (the team's) last 5 or 10 games, or the whole season. */
  range: 5 | 10 | 'season';
  venue?: 'all' | 'home' | 'away';
  /** Only second nights of a back-to-back, or only rested games. */
  rest?: 'b2b' | 'rested';
  /** The page's "hide blowout time" (on, as there, unless false). */
  hideBlowout?: boolean;
  /** "2026-27"; the newest one with games of his unless given. */
  season?: string;
}
const filtersOf = (p: Games): Filters => ({ window: p.range, venue: p.venue ?? 'all', blowout: p.hideBlowout ?? true, ...(p.rest ? { rest: p.rest } : {}) });

/** Left and right of a widget's content (kit.css). */
const PADDING = 16;

interface Size {
  /** The width it is laid out at, in px (the whiteboard scales the result). */
  width?: number;
}

function Widget({ kind, width, state, children }: { kind: string; width: number; state: KitData<unknown>['state'] | 'missing'; children?: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  return (
    <div ref={root} className={ROTAKIT_ROOT} style={{ width } as CSSProperties} data-rotakit={kind} data-state={state} data-testid={`rotakit-${kind}`}>
      <div className="rotakit-in">
        {state === 'loading' && <p className="muted">Loading…</p>}
        {state === 'failed' && <p className="error">Could not get this from Hoop Rotations. Try again in a bit.</p>}
        {children}
      </div>
      <TapTips within={root} />
    </div>
  );
}

/** Where he plays: the newest season with games of his, and his latest team in it, unless given. */
async function findPlayer(player: number, season?: string, team?: string): Promise<{ season: string; team: string } | null> {
  if (season && team) return { season, team };
  for (const s of season ? [season] : (await seasonList()).reverse()) {
    const teams = (await loadPlayers(s)).find(([id]) => id === player)?.[2];
    if (teams?.length && (!team || teams.includes(team))) return { season: s, team: team ?? teams.at(-1)! };
  }
  return null;
}

type PlayerProps = Games & Size & { player: number; team?: string };

function PlayerWidget({ kind, width, bars, ...p }: PlayerProps & { kind: string; width: number; bars: boolean }) {
  const got = useKitData(async () => {
    const at = await findPlayer(p.player, p.season, p.team);
    return { at, data: at && (await loadPlayerGames(at.season, at.team, p.player)) };
  }, [p.player, p.season, p.team]);
  const v = got.value;
  return (
    <Widget kind={kind} width={width} state={v && !v.at ? 'missing' : got.state}>
      {v && (v.at && v.data ? <PlayerBlock player={p.player} data={v.data} {...v.at} filters={filtersOf(p)} bars={bars} /> : <p className="muted">We have no games of this player in our data.</p>)}
    </Widget>
  );
}

/** A player's games as rotation bars, with his numbers for each game and the average line. */
export function PlayerBars({ width = 1100, ...p }: PlayerProps) {
  return <PlayerWidget kind="player-bars" width={width} bars {...p} />;
}

/** When a player, or each player of a team, usually sits down first and comes back, quarter by quarter. */
export function FirstChange({ width = 640, ...p }: Games & Size & ({ team: string; player?: undefined } | { player: number; team?: string })) {
  return p.player === undefined ? <TeamWidget width={width} {...p} team={p.team!} /> : <PlayerWidget kind="first-change" width={width} bars={false} {...p} player={p.player} />;
}

function TeamWidget({ width, ...p }: Games & { width: number; team: string }) {
  const got = useKitData(async () => {
    const season = p.season ?? (await newestSeason());
    return { season, data: await loadPlayerGames(season, p.team, 0) };
  }, [p.team, p.season]);
  return (
    <Widget kind="first-change" width={width} state={got.state}>
      {got.value && <TeamFirstChange {...got.value} team={p.team} filters={filtersOf(p)} />}
    </Widget>
  );
}

/** One game by its NBA id: both teams' rotation chart. `team`: this team's rows first. Its own width shows all of it, overtimes too. */
export function GameChart({ game, team = null, width }: Size & { game: string; team?: string | null }) {
  const got = useKitData(async () => {
    const season = /^\d{10}$/.test(game) ? seasonOf(game) : '';
    if (!(await seasonList()).includes(season)) return { g: null, entry: undefined, index: [], schedule: null };
    const [index, schedule] = await Promise.all([loadIndex(season), loadSchedule(season).catch(() => null)]);
    const g = index.some((e) => e.id === game) ? await loadGame(season, game) : null;
    return { g, index, schedule, entry: schedule?.find((e) => e.id === game) };
  }, [game]);
  const v = got.value;
  return (
    <Widget kind="game-chart" width={width ?? (v?.g ? Math.max(1200, Math.ceil(wholeChartWidth(v.g)) + 2 * PADDING) : v ? 640 : 1200)} state={v && !v.g ? 'missing' : got.state}>
      {v && (v.g ? <GameBlock key={game} g={v.g} index={v.index} schedule={v.schedule} team={team} /> : <NoGame id={game} entry={v.entry} />)}
    </Widget>
  );
}
