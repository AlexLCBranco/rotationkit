// Tunable pattern-engine settings. Change values here only.

export const PATTERN_CONFIG = {
  /** Heat-strip bucket size in seconds (regulation 48:00 → 96 buckets). */
  bucketSeconds: 30,
  blowout: {
    /** Absolute score margin at or above which time counts as blowout. */
    margin: 20,
    /** Only when less than this much time (s) is left in the period. */
    underSecondsLeft: 360,
    /** First period the rule applies to (4 = Q4; all OT periods are included). */
    fromPeriod: 4,
  },
} as const;

export type BlowoutConfig = typeof PATTERN_CONFIG.blowout;

/** Team page ("Typical stints" view). */
export const TEAM_PATTERN = {
  /** Players who played in fewer than this share of the selection's games go into the collapsed "Rarely used" group. */
  rarelyUsedShare: 1 / 3,
  /** With 2+ games, pattern bars shorter than this (seconds) are not drawn; hover/tap still gives the exact share. */
  minBarSeconds: 60,
};

export type TeamPatternConfig = typeof TEAM_PATTERN;

/** Foul-trouble coloring on the single-game chart. Per period: fouls at which a player is in caution / trouble. */
export const FOUL_TROUBLE: Record<'1' | '2' | '3' | '4', { caution: number | null; trouble: number }> = {
  '1': { caution: 2, trouble: 3 },
  '2': { caution: 3, trouble: 4 },
  '3': { caution: 4, trouble: 5 },
  /** Also used for every OT period. */
  '4': { caution: 4, trouble: 5 },
};

/** Game-type badge from the final margin (same cut-offs as the reference chart). */
export const GAME_TYPE = { blowoutMargin: 15, comfortableMargin: 10 } as const;

/** Single-game chart geometry. */
export const CHART = {
  /** Minimum timeline scale; at 18 px/min a 2:00 stint is 36 px, enough for an "m:ss" label inside. */
  minPxPerMinute: 18,
  /** Stints at least this long carry their duration inside the bar; shorter ones beside/above/below. */
  insideLabelMinSeconds: 120,
  /** Reserved width per character of the 12 px monospace labels (0.6 em ≈ 7.2 px, plus margin). */
  labelCharPx: 7.4,
  labelPadPx: 2,
  tickCharPx: 6.6,
  laneTopPx: 14,
  barPx: 20,
  laneBottomPx: 13,
} as const;

/** Game chart "Compact (both teams)" mode: thinner rows, no bottom label lane (a label with no room is left out). */
export const CHART_COMPACT = { laneTopPx: 9, barPx: 12, laneBottomPx: 0 } as const;
/** RK-49: the whiteboard's chart: only the bars, no lanes above or below them. */
export const CHART_BOARD = { laneTopPx: 2, barPx: 18, laneBottomPx: 2, minPxPerMinute: 13 } as const;
export type ChartGeo = { laneTopPx: number; barPx: number; laneBottomPx: number };

/** "Usual" overlay on the Games chart: typical stints over the team's previous `games` games (this one excluded). */
export const USUAL = {
  games: 10,
  /** No outline for a player who played fewer of those games than this. */
  minGames: 3,
} as const;

/**
 * Close game (Averages "Closers" table): the score margin was at most `margin` at some point in the last
 * `lastSeconds` of the 4th quarter or in overtime.
 */
export const CLOSE_GAME = {
  margin: 5,
  lastSeconds: 300,
} as const;

/**
 * RK-21 name tag on Averages and the player page: "back N games" shows while he has played at most `backMaxGames`
 * of the team's games since missing at least `backAfterMissed` in a row. ("out last N" shows whenever he missed the
 * team's latest game.)
 */
export const MISSED_TAG = {
  backAfterMissed: 2,
  backMaxGames: 3,
} as const;
