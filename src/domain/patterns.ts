// Pattern engine: on-court probability across games, with window / venue / blowout / with-without filters.
// Pure functions over normalized games of ONE season (mixing seasons throws).

import { inSet, type GameSet } from './gameSet.ts';
import { PATTERN_CONFIG, TEAM_PATTERN, type BlowoutConfig, type TeamPatternConfig } from './config.ts';
import { availabilityFor, buildAppearances, type AppearanceIndex } from './availability.ts';
import { seasonOf } from './season.ts';
import { matchesRest, restForTeam, type RestFilter, type RestInfo } from './rest.ts';
import { gameLength, periodEnd, periodStart, playedTo, REGULATION_LEN } from './time.ts';
import { usagePart, usageRate, type UsagePart } from './usage.ts';
import type { Game, PlayerGame } from './types.ts';

export type Window = 5 | 10 | 'season';
export type Venue = 'all' | 'home' | 'away';

/** RK-33: one or more team-mates. "with" = games every one of them played; "without" = games every one of them missed
 * while with the team. An empty list (just switched to With… / Without…, nothing picked yet) filters nothing. */
export interface WithWithout {
  players: number[];
  mode: 'with' | 'without';
}

export interface Filters {
  window: Window;
  venue: Venue;
  /** Rest before the game (absent = all games). */
  rest?: RestFilter;
  /** Exclude blowout time (default ON in the UI). */
  blowout: boolean;
  withWithout?: WithWithout;
  /** RK-13: which games count. Absent = regular season (the default); 'post' = play-in + playoffs of the season. */
  set?: 'post';
}

export const DEFAULT_FILTERS: Filters = { window: 'season', venue: 'all', blowout: true };

/** The same filters over the other set of games (RK-13). */
export function withSet(f: Filters, set: GameSet): Filters {
  const { set: _, ...rest } = f;
  void _;
  return set === 'post' ? { ...rest, set } : rest;
}

type Interval = [number, number];

/** Time excluded as blowout: Q4/OT, |margin| ≥ threshold, under N seconds left in the period. */
// Cached per game for the default rule (RK-8: Averages under 100 ms); game objects are never changed after loading.
const blowoutCache = new WeakMap<Game, Interval[]>();
export function blowoutIntervals(g: Game, cfg: BlowoutConfig = PATTERN_CONFIG.blowout): Interval[] {
  if (cfg !== PATTERN_CONFIG.blowout) return computeBlowoutIntervals(g, cfg);
  let v = blowoutCache.get(g);
  if (!v) blowoutCache.set(g, (v = computeBlowoutIntervals(g, cfg)));
  return v;
}
function computeBlowoutIntervals(g: Game, cfg: BlowoutConfig): Interval[] {
  const out: Interval[] = [];
  const marginAt = (i: number) => g.margin[i]![1];
  for (let p = cfg.fromPeriod; p <= g.periods; p++) {
    const [w0, w1] = [Math.max(periodStart(p), periodEnd(p) - cfg.underSecondsLeft), Math.min(periodEnd(p), playedTo(g))];
    // Margin segments [t_i, t_{i+1}) overlapping the window.
    for (let i = 0; i < g.margin.length; i++) {
      const a = Math.max(g.margin[i]![0], w0);
      const b = Math.min(i + 1 < g.margin.length ? g.margin[i + 1]![0] : Infinity, w1);
      if (b > a && Math.abs(marginAt(i)) >= cfg.margin) {
        const last = out[out.length - 1];
        if (last && last[1] === a) last[1] = b;
        else out.push([a, b]);
      }
    }
  }
  return out;
}

const overlap = (a0: number, a1: number, b0: number, b1: number) => Math.max(0, Math.min(a1, b1) - Math.max(a0, b0));
const overlapAll = (a0: number, a1: number, xs: Interval[]) => xs.reduce((s, [b0, b1]) => s + overlap(a0, a1, b0, b1), 0);

export interface Selection {
  season: string;
  team: string;
  filters: Filters;
  /** Selected games, oldest first. */
  games: Game[];
  /** Team games in the season before the window was applied (after venue / with-without). */
  candidates: number;
  withWithout?: {
    players: number[];
    names: string[];
    /** Games every picked player played. */
    withGames: number;
    /** Games every picked player missed while with the team. */
    withoutGames: number;
    /** Games where a picked player was not with the team (before arriving / after leaving): in neither group. */
    notWithTeam: number;
    /** True if any "without" game is decided by the appearance rule instead of an official list. */
    withoutEstimated: boolean;
  };
}

/**
 * Choose the games for a team: season games of that team (one season only), then venue, then rest, then
 * with/without, then the last-N window. Every step's count is exposed. Rest comes from `rest` (built from the
 * full season schedule) or, if absent, from the given games.
 */
export function selectGames(
  allGames: Game[],
  season: string,
  team: string,
  filters: Filters,
  idx?: AppearanceIndex,
  rest?: Map<string, RestInfo>,
): Selection {
  const seasonGames = allGames.filter((g) => seasonOf(g.id) === season);
  // RK-13: one set only (regular season unless asked for the postseason); the Cup final is in neither.
  const set: GameSet = filters.set ?? 'regular';
  let games = seasonGames
    .filter((g) => (g.home.tri === team || g.away.tri === team) && inSet(g.id, set))
    .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  if (filters.venue !== 'all') games = games.filter((g) => (filters.venue === 'home' ? g.home.tri : g.away.tri) === team);
  if (filters.rest) {
    const r = rest ?? restForTeam(seasonGames.map((g) => ({ id: g.id, date: g.date, home: g.home.tri, away: g.away.tri })), team);
    games = games.filter((g) => matchesRest(r.get(g.id)?.rest, filters.rest!));
  }

  let ww: Selection['withWithout'];
  if (filters.withWithout && filters.withWithout.players.length) {
    const { players, mode } = filters.withWithout;
    const ix = idx ?? buildAppearances(seasonGames);
    const withG: Game[] = [];
    const withoutG: Game[] = [];
    let notWith = 0;
    let estimated = false;
    for (const g of games) {
      const a = players.map((p) => availabilityFor(ix, g, team, p, true));
      if (a.some((x) => x.status === 'not-with-team')) notWith++;
      else if (a.every((x) => x.status === 'played')) withG.push(g);
      else if (a.every((x) => x.status === 'dnp' || x.status === 'out')) {
        withoutG.push(g);
        if (a.some((x) => x.source === 'rule')) estimated = true;
      }
    }
    const names = players.map(
      (player) =>
        seasonGames.flatMap((g) => g.players).find((p) => p.id === player)?.name ??
        seasonGames.flatMap((g) => g.inactive ?? []).find((p) => p.id === player)?.name ??
        String(player),
    );
    ww = { players, names, withGames: withG.length, withoutGames: withoutG.length, notWithTeam: notWith, withoutEstimated: estimated };
    games = mode === 'with' ? withG : withoutG;
  }
  const candidates = games.length;
  if (filters.window !== 'season') games = games.slice(-filters.window);
  return { season, team, filters, games, candidates, ...(ww ? { withWithout: ww } : {}) };
}

export interface PlayerPattern {
  id: number;
  name: string;
  /** Games in the selection he played in. */
  gamesPlayed: number;
  /** Average minutes per game played (seconds), full game incl. OT, blowout time removed if the filter is on. */
  avgMin: number;
  /** Average box-score minutes per game played (seconds), unfiltered. */
  avgBoxMin: number;
  /** Per regulation bucket: share of eligible time on court, over games he played (0..1); null if no eligible time. */
  onCourt: (number | null)[];
  /** Per bucket: games (of those he played) where he was on court at the bucket midpoint. */
  onAtMid: number[];
  /** Per bucket: games he played where the bucket midpoint is not excluded (denominator for onAtMid). */
  eligibleAtMid: number[];
}

export interface TeamPattern {
  selection: Selection;
  bucketSeconds: number;
  buckets: number;
  /** Games in the selection (= "based on N games"). */
  games: number;
  /** Per bucket: selected games whose midpoint is excluded as blowout. */
  blowoutAtMid: number[];
  players: PlayerPattern[];
}

export function teamPattern(sel: Selection, bucketSeconds: number = PATTERN_CONFIG.bucketSeconds, cfg: BlowoutConfig = PATTERN_CONFIG.blowout): TeamPattern {
  const n = Math.ceil(REGULATION_LEN / bucketSeconds);
  const bStart = (b: number) => b * bucketSeconds;
  const bEnd = (b: number) => Math.min(REGULATION_LEN, (b + 1) * bucketSeconds);
  const mid = (b: number) => (bStart(b) + bEnd(b)) / 2;

  type Acc = { p: PlayerGame; games: number; minSum: number; boxSum: number; on: number[]; elig: number[]; onMid: number[]; eligMid: number[] };
  const acc = new Map<number, Acc>();
  const blowoutAtMid = new Array<number>(n).fill(0);

  for (const g of sel.games) {
    const excl = sel.filters.blowout ? blowoutIntervals(g, cfg) : [];
    const exclMid = Array.from({ length: n }, (_, b) => excl.some(([a, c]) => a <= mid(b) && mid(b) < c));
    exclMid.forEach((x, b) => x && blowoutAtMid[b]!++);
    const eligible = Array.from({ length: n }, (_, b) => bEnd(b) - bStart(b) - overlapAll(bStart(b), bEnd(b), excl));
    const full = gameLength(g.periods);

    for (const p of g.players) {
      if (p.team !== sel.team || !p.played || !p.stints.length) continue;
      let a = acc.get(p.id);
      if (!a) {
        a = { p, games: 0, minSum: 0, boxSum: 0, on: new Array(n).fill(0), elig: new Array(n).fill(0), onMid: new Array(n).fill(0), eligMid: new Array(n).fill(0) };
        acc.set(p.id, a);
      }
      a.games++;
      a.boxSum += p.min;
      for (const [s, e] of p.stints) a.minSum += e - s - overlapAll(s, Math.min(e, full), excl);
      // Each stint visits only the buckets it touches (RK-8: Averages must update in under 100 ms); same sums, same
      // order of additions as walking every bucket × every stint.
      const on = new Array<number>(n).fill(0);
      const atMid = new Array<boolean>(n).fill(false);
      for (const [s, e] of p.stints) {
        const last = Math.min(n - 1, Math.ceil(Math.min(e, REGULATION_LEN) / bucketSeconds) - 1);
        for (let b = Math.max(0, Math.floor(s / bucketSeconds)); b <= last; b++) {
          on[b]! += overlap(s, e, bStart(b), bEnd(b)) - overlapAll(Math.max(s, bStart(b)), Math.min(e, bEnd(b)), excl);
          if (s <= mid(b) && mid(b) < e) atMid[b] = true;
        }
      }
      for (let b = 0; b < n; b++) {
        a.elig[b]! += eligible[b]!;
        a.on[b]! += Math.max(0, on[b]!);
        if (!exclMid[b]) {
          a.eligMid[b]!++;
          if (atMid[b]) a.onMid[b]!++;
        }
      }
    }
  }

  const players: PlayerPattern[] = [...acc.values()].map((a) => ({
    id: a.p.id,
    name: a.p.name,
    gamesPlayed: a.games,
    avgMin: a.minSum / a.games,
    avgBoxMin: a.boxSum / a.games,
    onCourt: a.on.map((x, b) => (a.elig[b]! > 0 ? x / a.elig[b]! : null)),
    onAtMid: a.onMid,
    eligibleAtMid: a.eligMid,
  }));
  players.sort((x, y) => y.avgMin - x.avgMin || x.name.localeCompare(y.name));
  return { selection: sel, bucketSeconds, buckets: n, games: sel.games.length, blowoutAtMid, players };
}

/** Player drill-down: his games in the selection with his stints (oldest first). */
export function playerGames(sel: Selection, playerId: number) {
  return sel.games.flatMap((g) => {
    const p = g.players.find((x) => x.id === playerId && x.team === sel.team);
    if (!p) return [];
    const home = g.home.tri === sel.team;
    return [{ gameId: g.id, date: g.date, opponent: home ? g.away.tri : g.home.tri, home, played: p.played, stints: p.stints, pts: p.pts, reb: p.reb, ast: p.ast, ...(p.ptsS ? { ptsS: p.ptsS } : {}), min: p.min, flagged: !!g.quality, reason: p.reason, reasonDetail: p.reasonDetail }];
  });
}

export interface QuarterAverages {
  id: number;
  name: string;
  gamesPlayed: number;
  /** Average seconds per game played: total and per period (index 0 = Q1; index 4 = all OT periods together). */
  min: number;
  minQ: number[];
  /** Average personal fouls per game played: total and per period (same indexing). */
  pf: number;
  pfQ: number[];
  /** Usage rate over the selection's games he played (whole games, `usage.ts`); null when none has the counts. */
  usg: number | null;
}

/**
 * Per-player averages over the selection's games he played. With the blowout filter on, minutes in excluded
 * (garbage) time are left out; fouls always count.
 */
export function quarterAverages(sel: Selection, cfg: BlowoutConfig = PATTERN_CONFIG.blowout): QuarterAverages[] {
  const acc = new Map<number, { name: string; gp: number; minQ: number[]; pfQ: number[]; usage: (UsagePart | null)[] }>();
  for (const g of sel.games) {
    const excl = sel.filters.blowout ? blowoutIntervals(g, cfg) : [];
    for (const p of g.players) {
      if (p.team !== sel.team || !p.played || !p.stints.length) continue;
      const a = acc.get(p.id) ?? { name: p.name, gp: 0, minQ: [0, 0, 0, 0, 0], pfQ: [0, 0, 0, 0, 0], usage: [] };
      acc.set(p.id, a);
      a.gp++;
      a.usage.push(usagePart(g, p));
      for (let q = 1; q <= g.periods; q++) {
        const [q0, q1] = [periodStart(q), periodEnd(q)];
        const i = Math.min(q, 5) - 1;
        for (const [s, e] of p.stints) {
          const [a0, a1] = [Math.max(s, q0), Math.min(e, q1)];
          if (a1 > a0) a.minQ[i]! += a1 - a0 - overlapAll(a0, a1, excl);
        }
      }
      // Fouls always count, including in garbage time: the blowout filter hides minutes only.
      for (const [, period] of p.fouls ?? []) a.pfQ[Math.min(period, 5) - 1]!++;
    }
  }
  return [...acc.entries()]
    .map(([id, a]) => ({
      id,
      name: a.name,
      gamesPlayed: a.gp,
      min: a.minQ.reduce((x, y) => x + y, 0) / a.gp,
      minQ: a.minQ.map((x) => x / a.gp),
      pf: a.pfQ.reduce((x, y) => x + y, 0) / a.gp,
      pfQ: a.pfQ.map((x) => x / a.gp),
      usg: usageRate(a.usage),
    }))
    .sort((x, y) => y.min - x.min);
}

export interface SitEvent {
  period: number;
  kind: 'out' | 'in';
  /** Median elapsed time of the event over the games where it happened. */
  t: number;
  /** Median game clock, rounded to 10 s, e.g. "4:40". */
  clock: string;
  /** Games the event happened in (≥ minGames). */
  n: number;
  /** Games of the selection he played (the games looked at). */
  of: number;
}

export const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
};

/**
 * "When does he sit?": per regulation quarter, his first sub-out before the quarter ends and his first entry
 * after the quarter starts, as the median game clock over the selection's games where it happened.
 * Only events seen in at least `minGames` games are returned. With the blowout filter on, substitutions in
 * excluded (garbage) time are ignored.
 */
export function sitPattern(sel: Selection, playerId: number, minGames = 3, cfg: BlowoutConfig = PATTERN_CONFIG.blowout): SitEvent[] {
  const times = new Map<string, number[]>();
  const push = (period: number, kind: 'out' | 'in', t: number) => {
    const k = `${period}:${kind}`;
    if (!times.has(k)) times.set(k, []);
    times.get(k)!.push(t);
  };
  let of = 0;
  for (const g of sel.games) {
    const p = g.players.find((x) => x.id === playerId && x.team === sel.team);
    if (!p?.played) continue;
    of++;
    const excl = sel.filters.blowout ? blowoutIntervals(g, cfg) : [];
    const garbage = (t: number) => excl.some(([a, b]) => a <= t && t < b);
    for (let q = 1; q <= 4; q++) {
      const [q0, q1] = [periodStart(q), periodEnd(q)];
      const inQ = p.stints.filter(([s, e]) => e > s && s >= q0 && e <= q1).sort((a, b) => a[0] - b[0]);
      const out = inQ.find(([, e]) => e < q1);
      if (out && !garbage(out[1])) push(q, 'out', out[1]);
      const entry = inQ.find(([s]) => s > q0);
      if (entry && !garbage(entry[0])) push(q, 'in', entry[0]);
    }
  }
  const out: SitEvent[] = [];
  for (const [k, ts] of times) {
    if (ts.length < minGames) continue;
    const [period, kind] = [Number(k.split(':')[0]), k.split(':')[1] as 'out' | 'in'];
    const t = median(ts);
    const remaining = Math.round((periodEnd(period) - t) / 10) * 10;
    out.push({ period, kind, t, clock: `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`, n: ts.length, of });
  }
  return out.sort((a, b) => a.t - b.t);
}

const QUARTER_WORDS = ['1st', '2nd', '3rd', '4th'];

/** RK-31: one box per regulation quarter, its first changes in time order ("sits 2:50", "in 8:10"). */
export interface SitCell {
  period: number;
  lines: { kind: 'out' | 'in'; text: string; sentence: string }[];
  /** Hover / tap text: the full sentences with the counts, or why the box is empty. */
  title: string;
}

/** Full sentence for one change, from the same numbers as the box: "In 21 of 24 games he first sat down with about 2:50 left in the 1st quarter." */
export const sitSentence = (e: SitEvent) =>
  `In ${e.n} of ${e.of} game${e.of === 1 ? '' : 's'} he first ${e.kind === 'out' ? 'sat down' : 'came in'} with about ${e.clock} left in the ${QUARTER_WORDS[e.period - 1]} quarter.`;

/** The four boxes Q1–Q4 for `sitPattern`'s events (same rule: seen in at least 3 games). */
export function sitCells(evs: SitEvent[], minGames = 3): SitCell[] {
  return [1, 2, 3, 4].map((period) => {
    const lines = evs
      .filter((e) => e.period === period)
      .sort((a, b) => a.t - b.t)
      .map((e) => ({ kind: e.kind, text: `${e.kind === 'out' ? 'sits' : 'in'} ${e.clock}`, sentence: sitSentence(e) }));
    const title = lines.length
      ? lines.map((l) => l.sentence).join('\n')
      : `Nothing to show for the ${QUARTER_WORDS[period - 1]} quarter: no change seen in ${minGames} or more games.`;
    return { period, lines, title };
  });
}

export interface TrendPoint {
  gameId: string;
  date: string;
  opponent: string;
  home: boolean;
  /** Seconds played (0 when he did not play). */
  min: number;
  status: 'played' | 'dnp';
  reason?: string;
  /** Game had garbage time (time excluded by the blowout rule). */
  garbage: boolean;
}

/**
 * Minutes per game over the selection (oldest first). Games where he was with the team but did not play are
 * included as DNP (0); games when he was not with the team are left out. Average is over games played.
 */
export function minutesTrend(sel: Selection, playerId: number, idx: AppearanceIndex, cfg: BlowoutConfig = PATTERN_CONFIG.blowout) {
  const points: TrendPoint[] = [];
  for (const g of sel.games) {
    const a = availabilityFor(idx, g, sel.team, playerId, true);
    if (a.status === 'not-with-team') continue;
    const p = g.players.find((x) => x.id === playerId && x.team === sel.team);
    const played = a.status === 'played' && !!p && p.stints.length > 0;
    const inactive = g.inactive?.find((x) => x.id === playerId);
    const reason = played ? undefined : (p?.reason ?? inactive?.reason ?? (a.status === 'out' ? 'INACTIVE' : undefined));
    const home = g.home.tri === sel.team;
    points.push({
      gameId: g.id,
      date: g.date,
      opponent: home ? g.away.tri : g.home.tri,
      home,
      min: played ? p!.stints.reduce((x, [s, e]) => x + e - s, 0) : 0,
      status: played ? 'played' : 'dnp',
      ...(reason ? { reason } : {}),
      garbage: blowoutIntervals(g, cfg).length > 0,
    });
  }
  const played = points.filter((x) => x.status === 'played');
  const avg = played.length ? played.reduce((x, y) => x + y.min, 0) / played.length : null;
  return { points, avg };
}

export interface TypicalStint {
  start: number;
  end: number;
  /** Share of eligible game-time he was on court during this stretch (0.5–1). */
  share: number;
}

/**
 * "Typical rotation": the stretches of regulation where he was on court in at least half of the selection's
 * games he played (exact to the second, not bucketed), split at quarter lines like the game chart. With one
 * game this is exactly that game's stints. Garbage time is left out when the blowout filter is on.
 * Stretches under `minSeconds` are dropped when more than one game is involved (noise at substitution times).
 */
export function typicalStints(sel: Selection, playerId: number, minSeconds = 10, cfg: BlowoutConfig = PATTERN_CONFIG.blowout): TypicalStint[] {
  type G = { on: Interval[]; excl: Interval[] };
  const gs: G[] = [];
  for (const g of sel.games) {
    const p = g.players.find((x) => x.id === playerId && x.team === sel.team);
    if (!p?.played || !p.stints.length) continue;
    gs.push({
      on: p.stints.filter(([s, e]) => e > s && s < REGULATION_LEN).map(([s, e]) => [s, Math.min(e, REGULATION_LEN)] as Interval),
      excl: sel.filters.blowout ? blowoutIntervals(g, cfg) : [],
    });
  }
  if (!gs.length) return [];
  const cuts = new Set<number>([0, REGULATION_LEN, 720, 1440, 2160]);
  for (const g of gs) for (const [a, b] of [...g.on, ...g.excl]) if (a <= REGULATION_LEN) (cuts.add(a), cuts.add(Math.min(b, REGULATION_LEN)));
  const xs = [...cuts].sort((a, b) => a - b);
  const out: (TypicalStint & { onTime: number; eligTime: number })[] = [];
  for (let i = 0; i < xs.length - 1; i++) {
    const [a, b] = [xs[i]!, xs[i + 1]!];
    const m = (a + b) / 2;
    let elig = 0;
    let on = 0;
    for (const g of gs) {
      if (g.excl.some(([x, y]) => x <= m && m < y)) continue;
      elig++;
      if (g.on.some(([x, y]) => x <= m && m < y)) on++;
    }
    if (!elig || on * 2 < elig) continue;
    const last = out[out.length - 1];
    const quarterLine = a % 720 === 0;
    if (last && last.end === a && !quarterLine) {
      last.end = b;
      last.onTime += on * (b - a);
      last.eligTime += elig * (b - a);
    } else out.push({ start: a, end: b, share: 0, onTime: on * (b - a), eligTime: elig * (b - a) });
  }
  return out
    .filter((s) => gs.length === 1 || s.end - s.start >= minSeconds)
    .map(({ start, end, onTime, eligTime }) => ({ start, end, share: onTime / eligTime }));
}

export interface PatternRow {
  player: PlayerPattern;
  /** Typical stretches to draw (with 2+ games, those under `minBarSeconds` left out). */
  bars: TypicalStint[];
  /** Played in fewer than `rarelyUsedShare` of the selection's games. */
  rarelyUsed: boolean;
}

/** Played in fewer than `rarelyUsedShare` of the selection's games (team page "Rarely used" group, both views). */
export function isRarelyUsed(gamesPlayed: number, games: number, cfg: TeamPatternConfig = TEAM_PATTERN): boolean {
  return gamesPlayed < games * cfg.rarelyUsedShare;
}

/** Team-page rows: bars to draw per player, and whether he goes in the "Rarely used" group (vs the window's game count). */
const rowsCache = new WeakMap<TeamPattern, PatternRow[]>();
export function teamPatternRows(tp: TeamPattern, cfg: TeamPatternConfig = TEAM_PATTERN, blowoutCfg: BlowoutConfig = PATTERN_CONFIG.blowout): PatternRow[] {
  if (cfg !== TEAM_PATTERN || blowoutCfg !== PATTERN_CONFIG.blowout) return computeTeamPatternRows(tp, cfg, blowoutCfg);
  let v = rowsCache.get(tp);
  if (!v) rowsCache.set(tp, (v = computeTeamPatternRows(tp, cfg, blowoutCfg)));
  return v;
}
function computeTeamPatternRows(tp: TeamPattern, cfg: TeamPatternConfig, blowoutCfg: BlowoutConfig): PatternRow[] {
  // With one game every real stint is drawn (matches the game chart); the 1:00 minimum only applies to 2+ games.
  const minBar = tp.games >= 2 ? cfg.minBarSeconds : 0;
  return tp.players.map((player) => ({
    player,
    bars: typicalStints(tp.selection, player.id, 10, blowoutCfg).filter((s) => s.end - s.start >= minBar),
    rarelyUsed: isRarelyUsed(player.gamesPlayed, tp.games, cfg),
  }));
}
