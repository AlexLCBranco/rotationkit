// Minimal shapes of the raw NBA responses (only the fields we read).

export interface RawBoxPlayer {
  personId: number;
  name: string;
  nameI?: string;
  familyName?: string;
  starter: string; // "1" | "0"
  played: string; // "1" | "0"
  /** On the court at this moment ("1" | "0"), while the game is played. */
  oncourt?: string;
  status?: string;
  notPlayingReason?: string;
  notPlayingDescription?: string;
  statistics: {
    minutes: string;
    points: number;
    reboundsTotal: number;
    assists: number;
    foulsPersonal: number;
    plusMinusPoints: number;
    fieldGoalsMade?: number;
    fieldGoalsAttempted?: number;
    threePointersMade?: number;
    threePointersAttempted?: number;
    freeThrowsMade?: number;
    freeThrowsAttempted?: number;
    reboundsOffensive?: number;
    reboundsDefensive?: number;
    turnovers?: number;
    steals?: number;
    blocks?: number;
  };
}

export interface RawBoxTeam {
  teamId: number;
  teamName: string;
  teamCity: string;
  teamTricode: string;
  score: number;
  players: RawBoxPlayer[];
  /** Team totals (only the fields we read). */
  statistics?: { fieldGoalsAttempted?: number; freeThrowsAttempted?: number; turnovers?: number };
}

export interface RawBoxscore {
  game: {
    gameId: string;
    gameEt: string;
    gameStatus: number;
    period: number;
    /** Time left in the period, e.g. "PT04M12.00S". */
    gameClock?: string;
    homeTeam: RawBoxTeam;
    awayTeam: RawBoxTeam;
  };
}

export interface RawAction {
  actionNumber: number;
  orderNumber: number;
  clock: string;
  period: number;
  teamTricode?: string;
  actionType: string;
  subType?: string;
  /** e.g. "technical", "flagrant" on free throws. */
  descriptor?: string;
  personId?: number;
  /** On a made shot: who passed him the ball. */
  assistPersonId?: number;
  /** All players involved (actor, assist, fouled, …). */
  personIdsFilter?: number[];
  /** "Made" / "Missed" on shots and free throws. */
  shotResult?: string;
  scoreHome: string;
  scoreAway: string;
}

export interface RawPlayByPlay {
  game: { gameId: string; actions: RawAction[] };
}

export interface RawRotation {
  resultSets: { name: string; headers: string[]; rowSet: (string | number | null)[][] }[];
}

export interface RawSummary {
  boxScoreSummary: {
    homeTeam: { teamTricode: string; players: { personId: number; name: string; nameI?: string; familyName?: string }[]; inactives?: unknown[] };
    awayTeam: { teamTricode: string; players: { personId: number; name: string; nameI?: string; familyName?: string }[]; inactives?: unknown[] };
  };
}

export interface RawGame {
  boxscore: RawBoxscore;
  playbyplay: RawPlayByPlay;
  /** Optional cross-check source (stats.nba.com). */
  gamerotation?: RawRotation;
  summary?: RawSummary;
}
