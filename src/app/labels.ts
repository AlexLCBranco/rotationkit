// Plain-words descriptions of a selection and of not-playing reasons.

import type { Selection } from '../domain/patterns.ts';
import { REST_WORDS } from '../domain/rest.ts';
import { formatDuration } from '../domain/time.ts';
import { SET_WORDS, type GameSet } from '../domain/gameSet.ts';

export function describeSelection(sel: Selection, names: Map<number, string>): string {
  const venue = sel.filters.venue === 'all' ? '' : `${sel.filters.venue} `;
  const rest = sel.filters.rest ? ` ${REST_WORDS[sel.filters.rest]}` : '';
  const base = (sel.filters.window === 'season' ? `All ${sel.season} ${venue}games` : `Last ${sel.filters.window} ${venue}games`) + rest;
  const ww = sel.filters.withWithout;
  if (!ww || !ww.players.length) return base;
  const who = ww.players.map((p, i) => names.get(p) ?? sel.withWithout?.names[i] ?? 'a team-mate');
  return `${base} ${ww.mode} ${andList(who)}`;
}

/** "A", "A and B", "A, B and C". */
export function andList(xs: string[]): string {
  return xs.length < 2 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;
}

/** "based on 12 games · regular season": always says which set of games (RK-13). */
export const basedOn = (n: number, set: GameSet = 'regular') => `based on ${n} game${n === 1 ? '' : 's'} · ${SET_WORDS[set]}`;

const REASONS: Record<string, string> = {
  INACTIVE_INJURY: 'Injury',
  DND_INJURY: 'Injury',
  DNP_INJURY: 'Injury',
  INACTIVE_GLEAGUE_TWOWAY: 'G League (two-way)',
  INACTIVE_GLEAGUE_ON_ASSIGNMENT: 'G League assignment',
  INACTIVE_PERSONAL: 'Personal',
  INACTIVE_NOT_WITH_TEAM: 'Not with team',
  NWT_NOT_WITH_TEAM: 'Not with team',
  INACTIVE_REST: 'Rest',
  INACTIVE_COACH: "Coach's decision",
  DNP_COACH: "Coach's decision",
  INACTIVE_CONCUSSION_PROTOCOL: 'Concussion protocol',
  INACTIVE_LEAGUE_SUSPENSION: 'Suspension',
  INACTIVE_TRADE: 'Trade',
  NWT_PERSONAL: 'Personal',
  DND_PERSONAL: 'Personal',
  DND_REST: 'Rest',
  DNP_REST: 'Rest',
  DND_LEAGUE_SUSPENSION: 'Suspension',
  DNP_LEAGUE_SUSPENSION: 'Suspension',
  NWT_LEAGUE_SUSPENSION: 'Suspension (not with team)',
  NWT_TEAM_SUSPENSION: 'Team suspension (not with team)',
};

export function reasonText(reason?: string, detail?: string): string | undefined {
  if (!reason && !detail) return undefined;
  const r = reason ? (REASONS[reason] ?? reason.replace(/^(INACTIVE|DND|DNP|NWT)_/, '').replace(/_/g, ' ').toLowerCase()) : undefined;
  return [r, detail].filter(Boolean).join(' — ');
}

export const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '0');

/** Minutes/durations as m:ss, truncated like NBA box scores. */
export const formatMin = (sec: number) => formatDuration(sec);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// RK-29: the site's one way to write a date, in its own words (never numbers only, never the browser's language).
/** "Dec 12" (inside a season's pages). */
export const shortDate = (iso: string) => `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${Number(iso.slice(8, 10))}`;
/** "Dec 12, 2026" (where the year is needed). */
export const longDate = (iso: string) => `${shortDate(iso)}, ${Number(iso.slice(0, 4))}`;
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
/** "Sat · Dec 12, 2026" (Home's date box). */
export const dayLabel = (iso: string) => `${WEEKDAYS[new Date(`${iso.slice(0, 10)}T12:00:00Z`).getUTCDay()]} · ${longDate(iso)}`;

/** "Sat, Dec 26" (RK-50: the day in Leaders' Games switch). */
export const dayShort = (iso: string) => `${dayLabel(iso).slice(0, 3)}, ${shortDate(iso)}`;

/** Hover text of every USG% column. */
export const USG_TITLE =
  'Usage rate: share of his team\'s plays he finishes while on court, 100 × (FGA + 0.44×FTA + TOV) × (team MIN / 5) / (MIN × team (FGA + 0.44×FTA + TOV)). Whole games (box score); over several games weighted by minutes.';

/** RK-44: a tip-off (UTC ISO) in the visitor's own time zone: the day as `dayLabel` ("Thu · Dec 17, 2026"). */
export const localDay = (tipUtc: string, timeZone?: string) => dayLabel(new Date(tipUtc).toLocaleDateString('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }));
/** RK-44: a tip-off's clock time in the visitor's own time zone: "7:30 PM". */
export const localTime = (tipUtc: string, timeZone?: string) => new Date(tipUtc).toLocaleTimeString('en-US', { timeZone, hour: 'numeric', minute: '2-digit' });
