// RK-48 (private site only): the "rotakit": three of this site's views as live widgets for the gauntlet whiteboard. RK-49:
// they have a look of their own (blocks.tsx, kit.css), readable when small; the data and the bars are the site's.
// scripts/build-rotakit.ts builds it into <build>/rotakit/ next to the site; what differs from the site is in
// src/app/kit.ts. React comes from the whiteboard's page (globalThis.__rotakitHost).

import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { loadGame, loadIndex, loadPlayers, loadSchedule } from '../app/data.ts';
import { ROTAKIT_IN, ROTAKIT_ROOT } from '../app/kit.ts';
import { TapTips } from '../components/TapTips.tsx';
import { loadPlayerGames, playerSelection } from '../components/PlayerGames.tsx';
import type { Filters } from '../domain/patterns.ts';
import { seasonOf } from '../domain/season.ts';
import { barsWidth, GameBlock, gameWidth, NoGame, PlayerBarsBlock, PlayerFirstChange, TeamFirstChange } from './blocks.tsx';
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

/** Left and right of a widget's content together (kit.css). */
const EDGES = 20;
/** The width each widget is laid out at when it is given none, and the narrowest it is laid out at. */
const PLAYER_FIRST = 560;
const TEAM_FIRST = 740;
const GAME = 860;
const MISSING = 480;

interface Size {
  /** The box to fill, in px. With no box a widget takes the room it needs; with a width only, the height it needs. */
  width?: number;
  height?: number;
}

/** How many times the layout is made wider or narrower to have the box's own shape (its height can change with it). */
const TRIES = 4;

/**
 * The content is laid out at least `natural` wide, in the shape of the box, and scaled as a whole to fill it: whatever
 * the box, nothing is cut and nothing scrolls. Without a box it is drawn at its own size.
 */
function useFit(natural: number, box: Size, state: string) {
  const el = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ layout: natural, tall: 0 });
  const width = box.width ?? natural;
  const { height } = box;
  useLayoutEffect(() => {
    const inner = el.current!;
    let tries = 0;
    let layout = 0;
    const measure = () => {
      const tall = inner.offsetHeight;
      if (!tall) return; // not shown now
      const want = Math.max(natural, height ? Math.round((width * tall) / height) : width);
      if (!layout || (Math.abs(want - layout) > 1 && tries < TRIES)) {
        tries++;
        layout = want;
      }
      setSize((s) => (s.layout === layout && s.tall === tall ? s : { layout, tall }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(inner);
    return () => ro.disconnect();
  }, [natural, width, height, state]);
  const layout = Math.max(natural, size.layout);
  const scale = Math.min(width / layout, height && size.tall ? height / size.tall : Infinity);
  return {
    el,
    root: { width, height: height ?? (scale === 1 ? undefined : size.tall * scale) },
    inner: { width: layout, ...(scale === 1 ? {} : { transform: `scale(${scale})` }) },
  };
}

function Widget({ kind, natural, box, state, children }: { kind: string; natural: number; box: Size; state: KitData<unknown>['state'] | 'missing'; children?: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const fit = useFit(natural + EDGES, box, state);
  return (
    <div ref={root} className={ROTAKIT_ROOT} style={fit.root} data-rotakit={kind} data-state={state} data-testid={`rotakit-${kind}`}>
      <div ref={fit.el} className={ROTAKIT_IN} style={fit.inner}>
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

function PlayerWidget({ kind, bars, ...p }: PlayerProps & { kind: string; bars: boolean }) {
  const got = useKitData(async () => {
    const at = await findPlayer(p.player, p.season, p.team);
    return { at, data: at && (await loadPlayerGames(at.season, at.team, p.player)) };
  }, [p.player, p.season, p.team]);
  const v = got.value;
  const filters = filtersOf(p);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const c = useMemo(() => (v?.at && v.data ? playerSelection(v.data, v.at.season, v.at.team, p.player, filters) : null), [v, p.player, JSON.stringify(filters)]);
  const Block = bars ? PlayerBarsBlock : PlayerFirstChange;
  return (
    <Widget kind={kind} natural={v && !c ? MISSING : bars ? barsWidth(c) : PLAYER_FIRST} box={p} state={v && !v.at ? 'missing' : got.state}>
      {v && (v.at && c ? <Block player={p.player} c={c} {...v.at} filters={filters} /> : <p className="muted">We have no games of this player in our data.</p>)}
    </Widget>
  );
}

/** A player's games as rotation bars, with his numbers for each game and the average line. */
export function PlayerBars(p: PlayerProps) {
  return <PlayerWidget kind="player-bars" bars {...p} />;
}

/** What a player, or each player of a team, does in each quarter: when he sits down and comes back, and in how many games. */
export function FirstChange(p: Games & Size & ({ team: string; player?: undefined } | { player: number; team?: string })) {
  return p.player === undefined ? <TeamWidget {...p} team={p.team!} /> : <PlayerWidget kind="first-change" bars={false} {...p} player={p.player} />;
}

function TeamWidget(p: Games & Size & { team: string }) {
  const got = useKitData(async () => {
    const season = p.season ?? (await newestSeason());
    return { season, data: await loadPlayerGames(season, p.team, 0) };
  }, [p.team, p.season]);
  return (
    <Widget kind="first-change" natural={TEAM_FIRST} box={p} state={got.state}>
      {got.value && <TeamFirstChange {...got.value} team={p.team} filters={filtersOf(p)} />}
    </Widget>
  );
}

/** One game by its NBA id: both teams' rotation chart. `team`: this team's rows first. */
export function GameChart({ game, team = null, ...box }: Size & { game: string; team?: string | null }) {
  const got = useKitData(async () => {
    const season = /^\d{10}$/.test(game) ? seasonOf(game) : '';
    if (!(await seasonList()).includes(season)) return { g: null, entry: undefined };
    const [index, schedule] = await Promise.all([loadIndex(season), loadSchedule(season).catch(() => null)]);
    const g = index.some((e) => e.id === game) ? await loadGame(season, game) : null;
    return { g, entry: schedule?.find((e) => e.id === game) };
  }, [game]);
  const v = got.value;
  return (
    <Widget kind="game-chart" natural={v ? (v.g ? gameWidth(v.g) : MISSING) : GAME} box={box} state={v && !v.g ? 'missing' : got.state}>
      {v && (v.g ? <GameBlock key={game} g={v.g} team={team} /> : <NoGame id={game} entry={v.entry} />)}
    </Widget>
  );
}
