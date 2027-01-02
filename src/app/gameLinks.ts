// The link from a game's score line to the same game in calendarkit. The date is always the NBA's US-Eastern game date
// (Game.date comes from the box score's gameEt), also for games that end after midnight UTC.

/** calendarkit's league list view on that game's day, with the game selected (calendarkit honors date/game once its
 *  own change lands; until then the link opens on today). */
import { IS_PRIVATE } from './site.ts';

export const CALENDARKIT_BASE_URL = 'https://gauntlet-home.vercel.app';

export function calendarkitUrl(g: { id: string; date: string }, base = CALENDARKIT_BASE_URL): string {
  const q = new URLSearchParams({ view: 'league', layout: 'list', date: g.date, game: g.id });
  return `${base.replace(/\/+$/, '')}/calendar?${q}`;
}

/** RK-63: a team's whole schedule in calendarkit (its src/App.tsx, `urlOf` / `teamLinkUrl`: view, layout, team). */
export const teamScheduleUrl = (team: string, base = CALENDARKIT_BASE_URL): string => `${base}/calendar?${new URLSearchParams({ view: 'team', layout: 'calendar', team })}`;

/** RK-63: a game's board on the whiteboard (the gauntlet's src/games/gameBoards.ts, `gameAddress`). */
export const gameBoardUrl = (id: string, base = CALENDARKIT_BASE_URL): string => `${base}/?game=${encodeURIComponent(id)}`;

/** RK-63: the StatMuse builder about a player, by full name (the gauntlet's src/rosters/links.ts, `statmuseUrl`). */
export const statmuseUrl = (fullName: string): string => `https://statmuse-builder.vercel.app/?player=${encodeURIComponent(fullName)}`;

/**
 * RK-73: databallr's two tools, opened on a player. Its addresses change when a team and players are picked (read in a
 * browser on 2027-01-02, and opened again from nothing): NBA player ids, our team codes, a season by the year it ends in.
 */
const seasonEnd = (season: string) => Number(season.slice(0, 4)) + 1;
/** WOWY: how the team does with him on the court and without him. */
export const wowyUrl = (p: { id: number; team: string; season: string }): string => `https://databallr.com/wowy?${new URLSearchParams({ team: p.team, from: String(seasonEnd(p.season)), to: String(seasonEnd(p.season)), players: String(p.id) })}`;
/** Stat Line Shift: how his numbers change with a team-mate on or off the court (the team-mates are picked there). */
export const statLineShiftUrl = (p: { id: number; team: string; season: string }): string => `https://databallr.com/StatLineShift/${p.team}/${seasonEnd(p.season)}/${seasonEnd(p.season)}/${p.id}/regular`;

/** RK-41: Hoops Junkie's game pages (box score), private site only: the public build has no address at all (empty
 *  here, so the text is not in its files). */
export const BOX_SCORE_BASE_URL: string = IS_PRIVATE ? 'https://hoopsjunkie.io' : '';

/**
 * RK-41: a game's box score page: /games/<US-Eastern game date>/<away>-vs-<home>, lowercase tricodes (docs/DECISIONS.md,
 * 2026-11-05; calendarkit's gameLinkUrl, src/slate/links.ts, the same rule, verified there on 2026-10-29: the ET date
 * also for games that end after midnight UTC). calendarkit has no tricode exceptions, so there are none here. The
 * date is the game's ET date (Game.date, the index's and the schedule's `date`). Undefined on the public site or
 * without both teams.
 */
export function boxScoreUrl(g: { date: string; away: string; home: string }, base: string = BOX_SCORE_BASE_URL): string | undefined {
  if (!base || !g.date || !g.away || !g.home) return undefined;
  return `${base.replace(/\/+$/, '')}/games/${g.date}/${g.away.toLowerCase()}-vs-${g.home.toLowerCase()}`;
}
