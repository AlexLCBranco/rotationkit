// RK-42: the right column of a team's page on a wide screen. It lives in the space RK-37 frees: after the chart and its
// "Games" squares on one line. Shown only when at least SIDE.minFree px are left there; never on a phone.
// What it shows: the team's last game of the season (score, who did not play and why, the five who finished the 4th)
// and one player's last 5 games he played.

import { dnpLabel } from '../app/dnp.ts';
import { CHART_BOX_MAX, chartLayout, SQ_GAP, squaresColWidth } from './chartLayout.ts';
import { regulationClosers } from './slate.ts';
import { q4Seconds } from './fullQ4.ts';
import { seasonOf } from './season.ts';
import type { Game } from './types.ts';

export const SIDE = {
  /** Free pixels beside the chart and its squares needed to draw the column. */
  minFree: 360,
  /** Gap between the squares and the column. */
  gap: 24,
  /** The column never gets wider than this. */
  maxWidth: 420,
  /** Games in "Last 5 games". */
  lastN: 5,
} as const;

/**
 * Width of the right column (px), or null when it is not drawn. `blockW`: the width of the team's block; `left`: the
 * chart's columns left of the timeline (names, MIN; the widest of the page's views); `games`: squares per player (the
 * selection's games). The chart keeps the width RK-37 gives it (`chartLayout`, which can go past the old 1,168 px box
 * when long names meet the timeline's minimum) and the squares need one line after it.
 */
export function sideColumnWidth(blockW: number, left: number, games: number, phone: boolean, cfg = SIDE): number | null {
  if (phone || blockW <= 0) return null;
  const { W } = chartLayout(CHART_BOX_MAX, left, games, false);
  const need = left + W + SQ_GAP + squaresColWidth(Math.max(1, games), false);
  const free = blockW - need;
  if (free < cfg.minFree) return null;
  return Math.min(cfg.maxWidth, free - cfg.gap);
}

/** RK-44: the player page's content keeps its old width (1,380 px page less its 16 px sides). */
export const PLAYER_MAIN = 1348;
/** RK-44: page side padding (16 px each side). */
const PAGE_PAD = 32;

/**
 * RK-44: width of the player page's right column (px), or null when it is not drawn. `pageW`: the page's outer width.
 * The page's content keeps PLAYER_MAIN; the column needs SIDE.minFree px after it. Never on a phone.
 */
export function playerSideWidth(pageW: number, phone: boolean, cfg = SIDE): number | null {
  if (phone || pageW <= 0) return null;
  const free = pageW - PAGE_PAD - PLAYER_MAIN;
  if (free < cfg.minFree) return null;
  return Math.min(cfg.maxWidth, free - cfg.gap);
}

export interface NotPlayed {
  id: number;
  name: string;
  /** "DNP – CD", "OUT – injury/illness", "Inactive", … (the game page's words). */
  tag: string;
  detail?: string;
}

export interface LastGameCard {
  game: Game;
  opp: string;
  home: boolean;
  own: number;
  their: number;
  won: boolean;
  /** On court at the end of the 4th quarter, most 4th-quarter minutes first. */
  closers: { id: number; name: string }[];
  /** Did not play: box-score DNPs, then the official inactive list. */
  notPlayed: NotPlayed[];
}

/** The team's games of one season, newest first. */
export const teamGamesNewest = (games: Game[], team: string, season: string) =>
  games
    .filter((g) => seasonOf(g.id) === season && (g.home.tri === team || g.away.tri === team))
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

/** Who did not play for `team` in `g`, with the reasons the source gives (same rows as the game page's DNP rows). */
export function notPlayedIn(g: Game, team: string): NotPlayed[] {
  const out: NotPlayed[] = [];
  const add = (id: number, name: string, l: ReturnType<typeof dnpLabel>) => out.push({ id, name, tag: l.tag, ...(l.detail ? { detail: l.detail } : {}) });
  for (const p of g.players) if (p.team === team && !(p.played && p.stints.length)) add(p.id, p.name, dnpLabel(p.reason, p.reasonDetail));
  for (const p of g.inactive ?? []) if (p.team === team && !out.some((x) => x.id === p.id)) add(p.id, p.name, dnpLabel(p.reason, p.reasonDetail, true));
  return out;
}

export function lastGameCard(games: Game[], team: string, season: string): LastGameCard | null {
  const g = teamGamesNewest(games, team, season)[0];
  if (!g) return null;
  const home = g.home.tri === team;
  const [own, their] = home ? [g.home.score, g.away.score] : [g.away.score, g.home.score];
  const closers = regulationClosers(g, team)
    .map((p) => ({ p, q4: q4Seconds(p, g.periods) }))
    .sort((a, b) => b.q4 - a.q4 || a.p.name.localeCompare(b.p.name))
    .map(({ p }) => ({ id: p.id, name: p.name }));
  return { game: g, opp: home ? g.away.tri : g.home.tri, home, own, their, won: own > their, closers, notPlayed: notPlayedIn(g, team) };
}

/** A player's last `n` games he played for `team` in the season (on court at least once), newest first. */
export function lastPlayedGames(games: Game[], team: string, season: string, player: number, n: number = SIDE.lastN): Game[] {
  return teamGamesNewest(games, team, season)
    .filter((g) => g.players.some((p) => p.id === player && p.team === team && p.played && p.stints.length > 0))
    .slice(0, n);
}
