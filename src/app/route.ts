// App state lives in the URL (RK-14: a real path + query, not a hash), so every view is linkable, the back button
// works, and a game / player / team address is a real page the server answers with its own title and preview tags
// (scripts/lib/pages.ts).
//   /team/ORL?s=2025-26&w=10&v=home&b=0&p=1630532&m=without&gs=post
//   /player/ORL/1630532?…same filters
//   (private site, RK-53: &show=h2 | q4 = only the 2nd half / 4th quarter of each game)
//   (private site, RK-55: &fc=q4-rest = only the games of one line of a First change box)
//   (private site, RK-69: &cmp=player | LAL-1629029 | self | game | 0022600428 = a second half under the first: another
//   player, himself with other filters, or one game over his usual; cw, cv, crest, cb, cp, cm = the second half's own filters)
//   /player?name=Luka%20Don%C4%8Di%C4%87&s=…  a player by full name (other apps): resolved, then replaced by the line above
//   /game/0022500093?t=ORL&s=2025-26…  main screen: a team's game (t = whose games the picker lists)
//   /game/0022500093?t=ORL&day=2026-11-12  same, opened from By day (previous / next game of that day, back link)
//   /?date=2026-11-12&s=2026-27&nb=1   Home (RK-20: the day's games; date; nb=1 → No blowouts on the leaders panel).
//   The old By day address /games?view=day&date=… opens the same page.
//   /q4/0022500093?t=ORL…               same game, 4th quarter + OT only
//   /leaders?s=2025-26&w=10&part=h2&ot=1&sort=pts|usg&lt=ORL&gt=1   Leaders (lt = team filter, gt=1 keeps garbage time)
//   Private site (RK-50): /leaders?s=2026-27 = one night (the latest day with data), &date=2026-12-26 = that day, w=5 | 10 |
//   season = the averages (on the public site no w = the season)
//   /fullq4?s=2026-27&th=11&nb=1   Full Q4 (th=11 → 11:00+, nb=1 → exclude blowouts)
//   /q4rest?s=2026-27&lt=CLE&all=1&sort=sit&flip=1&pl=CLE-1628378   RK-34 rest and return (lt = team filter, all=1 =
//   everyone, not only main players; sort + flip = the column order; pl = the row whose games are shown)
//   (private site, RK-58: &mine=1 on /leaders, /fullq4 and /q4rest = only the players with a star; who they are is never in an address)
//   /help?sec=garbage   "How to read this" (sec = the part to open at)
//   / → Home, for everyone (RK-20)
// Old links keep working: `/#/…` (the hash form used until RK-14) and `/?game=<id>` open the same view and the
// address becomes the new one (here() / DeepLink.tsx).

import { useEffect, useState } from 'react';
import type { Filters, Venue, Window } from '../domain/patterns.ts';
import { formatPick, parsePick, type PickedPattern } from '../domain/quarterPatterns.ts';
import { RR_SORTS, type RRSort } from '../domain/restReturn.ts';
import { isShowPart, type ShowPart } from '../domain/showPart.ts';
import { BASE } from './kit.ts';
import { IS_PRIVATE } from './site.ts';
import { expect as expectUrl, onUrlChange } from './pageHistory.ts';

export type Route =
  | { view: 'team'; team: string | null; season: string | null; filters: Filters; vs?: string | null }
  | { view: 'player'; team: string; player: number; season: string | null; filters: Filters; /** RK-53 (private site): only this part of each game (`show=h2|q4`); never carried to another player. */ show?: ShowPart | undefined; /** RK-55 (private site): only the games of this line of a First change box (`fc=q4-rest`); never carried either. */ pattern?: PickedPattern | undefined; /** RK-69 (private site): the second half under the first; never carried either. */ compare?: Compare | undefined }
  | { view: 'playerName'; name: string; team: null; season: string | null; filters: Filters }
  | { view: 'game'; game: string; team: string | null; season: string | null; filters: Filters; tab?: 'games' | 'q4'; day?: string | null }
  | { view: 'day'; team: string | null; season: string | null; filters: Filters; day: DayQuery }
  | { view: 'leaders'; team: string | null; season: string | null; filters: Filters; leaders: LeadersQuery }
  | { view: 'fullq4'; team: string | null; season: string | null; filters: Filters; fullq4: FullQ4Query }
  | { view: 'q4rest'; team: string | null; season: string | null; filters: Filters; q4rest: Q4RestQuery }
  | { view: 'help'; team: string | null; season: string | null; filters: Filters; section: string | null };

/** RK-69: what the second half shows. Another player without filters of his own follows the first half's. */
export type Compare =
  | { with: 'player'; who: { team: string; player: number } | null; filters?: Filters | undefined }
  | { with: 'self'; filters: Filters }
  /** null = his latest game. */
  | { with: 'game'; game: string | null };

/** Games tab, By day. */
export interface DayQuery {
  /** YYYY-MM-DD; null = the latest day with finished games. */
  date: string | null;
  /** Q4 minutes leaders panel only: leave out games with 4th-quarter garbage time (Full Q4's rule). */
  noBlowouts: boolean;
}
export const DEFAULT_DAY: DayQuery = { date: null, noBlowouts: false };
const isDate = (d: string | null): d is string => !!d && /^\d{4}-\d{2}-\d{2}$/.test(d);

export const DEFAULT_FULLQ4: FullQ4Query = { threshold: 'full', noBlowouts: false };

/** Full Q4 tab settings (season leaderboard; the by-date view is the Games tab's By day). */
export interface FullQ4Query {
  threshold: 'full' | '11';
  noBlowouts: boolean;
  /** RK-58 (private site): only the players with a star. */
  mine?: boolean;
}

/** RK-34 "4th quarter: rest and return" settings. */
export interface Q4RestQuery {
  /** Only this team's players; null = every team. */
  only: string | null;
  /** Everyone, not only each team's main players. */
  all: boolean;
  sort: RRSort;
  /** The sort column's other direction. */
  flip: boolean;
  /** The row whose games are listed ("CLE-1628378"); null = the first row. */
  pick: string | null;
  /** RK-58 (private site): only the players with a star. */
  mine?: boolean;
}
export const DEFAULT_Q4REST: Q4RestQuery = { only: null, all: false, sort: 'hits', flip: false, pick: null };

export const DEFAULT_LEADERS: LeadersQuery = { part: 'q4', ot: false, sort: 'min', only: null, noGarbage: true, ...(IS_PRIVATE ? { night: true } : {}) };

/** Leaders tab settings (window comes from filters.window). */
export interface LeadersQuery {
  part: 'q4' | 'h2';
  ot: boolean;
  sort: 'min' | 'pts' | 'usg';
  /** Only this team's players; null = all teams. */
  only: string | null;
  /** Leave out garbage time (default on; `gt=1` in the URL keeps it). */
  noGarbage: boolean;
  /** RK-50 (private site only): one night's games instead of averages; `filters.window` is not used then. */
  night?: boolean;
  /** That night, YYYY-MM-DD; none = the latest day with data. */
  date?: string | null;
  /** RK-58 (private site): only the players with a star. */
  mine?: boolean;
}

/** The filters in an address; `pre` = "c" for the second half of a comparison (RK-69). */
function parseFilters(q: URLSearchParams, pre = ''): Filters {
  const w = q.get(`${pre}w`);
  const window: Window = w === '5' ? 5 : w === '10' ? 10 : 'season';
  const v = q.get(`${pre}v`);
  const venue: Venue = v === 'home' || v === 'away' ? v : 'all';
  // RK-33: p=1,2 (several team-mates); an old link's p=1 is a list of one.
  const ps = (q.get(`${pre}p`) ?? '').split(',').map(Number).filter((n) => Number.isInteger(n) && n > 0);
  const players = [...new Set(ps)];
  const m = q.get(`${pre}m`);
  const rest = q.get(`${pre}rest`);
  return {
    window,
    venue,
    ...(rest === 'b2b' || rest === 'rested' ? { rest } : {}),
    blowout: q.get(`${pre}b`) !== '0',
    ...(m === 'with' || m === 'without' ? { withWithout: { players, mode: m } } : {}),
    // (which set of games: one choice for the whole page)
    ...(q.get('gs') === 'post' ? { set: 'post' as const } : {}),
  };
}

function parseCompare(q: URLSearchParams): Compare | undefined {
  const c = q.get('cmp') ?? '';
  const own = q.has('cw') ? { filters: parseFilters(q, 'c') } : {};
  if (c === 'self') return { with: 'self', filters: parseFilters(q, 'c') };
  if (c === 'game' || /^\d{10}$/.test(c)) return { with: 'game', game: c === 'game' ? null : c };
  const [, team, player] = /^([A-Z]{3})-(\d+)$/.exec(c) ?? [];
  if (team) return { with: 'player', who: { team, player: Number(player) }, ...own };
  return c === 'player' ? { with: 'player', who: null, ...own } : undefined;
}

function writeCompare(q: URLSearchParams, c: Compare) {
  q.set('cmp', c.with === 'game' ? (c.game ?? 'game') : c.with === 'player' && c.who ? `${c.who.team}-${c.who.player}` : c.with);
  const f = c.with === 'game' ? undefined : c.filters;
  if (!f) return;
  q.set('cw', String(f.window)); // always: it says the second half has filters of its own
  if (f.venue !== 'all') q.set('cv', f.venue);
  if (f.rest) q.set('crest', f.rest);
  if (!f.blowout) q.set('cb', '0');
  if (f.withWithout) {
    if (f.withWithout.players.length) q.set('cp', f.withWithout.players.join(','));
    q.set('cm', f.withWithout.mode);
  }
}

/** A route from an address: the path form ("/game/1?t=ORL") or the old hash form ("#/game/1?t=ORL"). */
export function parse(url: string): Route {
  const [path = '', query = ''] = url.replace(/^#?\/*/, '').split('?');
  const q = new URLSearchParams(query);
  const w = q.get('w');
  const filters = parseFilters(q);
  const season = q.get('s');
  const t = q.get('t');
  const parts = path.split('/').filter(Boolean);
  const mine = IS_PRIVATE && q.get('mine') === '1' ? { mine: true } : {};
  if (parts[0] === 'player' && parts[1] && Number(parts[2])) {
    const show = q.get('show');
    const pattern = IS_PRIVATE ? parsePick(q.get('fc')) : undefined;
    const compare = IS_PRIVATE ? parseCompare(q) : undefined;
    return { view: 'player', team: parts[1], player: Number(parts[2]), season, filters, ...(IS_PRIVATE && isShowPart(show) ? { show } : {}), ...(pattern ? { pattern } : {}), ...(compare ? { compare } : {}) };
  }
  if (parts[0] === 'player' && !parts[1]) return { view: 'playerName', name: (q.get('name') ?? '').trim(), team: null, season, filters };
  const day = q.get('day');
  const from = isDate(day) ? { day } : {};
  if (parts[0] === 'game' && parts[1]) return { view: 'game', game: parts[1], team: t, season, filters, ...from };
  if (parts[0] === 'q4') return { view: 'game', game: parts[1] ?? 'latest', team: t, season, filters, tab: 'q4', ...from };
  if (parts[0] === 'games') {
    const date = q.get('date');
    if (q.get('view') === 'day') return { view: 'day', team: t, season, filters, day: { date: isDate(date) ? date : null, noBlowouts: q.get('nb') === '1' } };
    return { view: 'game', game: 'latest', team: t, season, filters };
  }
  if (parts[0] === 'leaders') {
    // RK-50: no "w" in the address = Last night (private site)
    const date = q.get('date');
    const night = IS_PRIVATE && w !== '5' && w !== '10' && w !== 'season' ? { night: true, ...(isDate(date) ? { date } : {}) } : {};
    return {
      view: 'leaders',
      team: t,
      season,
      filters,
      leaders: { part: q.get('part') === 'h2' ? 'h2' : 'q4', ot: q.get('ot') === '1', sort: q.get('sort') === 'pts' ? 'pts' : q.get('sort') === 'usg' ? 'usg' : 'min', only: q.get('lt'), noGarbage: q.get('gt') !== '1', ...night, ...mine },
    };
  }
  if (parts[0] === 'fullq4') return { view: 'fullq4', team: t, season, filters, fullq4: { threshold: q.get('th') === '11' ? '11' : 'full', noBlowouts: q.get('nb') === '1', ...mine } };
  if (parts[0] === 'q4rest') {
    const sort = RR_SORTS.find((x) => x === q.get('sort')) ?? 'hits';
    const pl = q.get('pl');
    return { view: 'q4rest', team: t, season, filters, q4rest: { only: q.get('lt'), all: q.get('all') === '1', sort, flip: q.get('flip') === '1', pick: pl && /^[A-Z]{3}-\d+$/.test(pl) ? pl : null, ...mine } };
  }
  if (parts[0] === 'help') return { view: 'help', team: t, season, filters, section: q.get('sec') };
  if (parts[0] === 'team') return { view: 'team', team: parts[1] ?? null, season, filters, vs: q.get('vs') };
  // The bare address (and anything unknown) is Home (RK-20).
  if (!parts.length) {
    const date = q.get('date');
    return { view: 'day', team: t, season, filters, day: { date: isDate(date) ? date : null, noBlowouts: q.get('nb') === '1' } };
  }
  return { view: 'game', game: 'latest', team: t, season, filters };
}

/** A page's address: a path on this site, the whole address in the whiteboard's kit (RK-48). */
export const format = (r: Route): string => BASE + pathOf(r);

function pathOf(r: Route): string {
  const q = new URLSearchParams();
  if (r.view === 'day' && r.day.date) q.set('date', r.day.date);
  if (r.view === 'playerName') q.set('name', r.name);
  if (r.season) q.set('s', r.season);
  if (r.view === 'leaders' && r.leaders.night) {
    if (r.leaders.date) q.set('date', r.leaders.date);
  } else if (r.filters.window !== 'season' || (IS_PRIVATE && r.view === 'leaders')) q.set('w', String(r.filters.window));
  if (r.filters.venue !== 'all') q.set('v', r.filters.venue);
  if (r.filters.rest) q.set('rest', r.filters.rest);
  if (!r.filters.blowout) q.set('b', '0');
  if (r.filters.withWithout) {
    if (r.filters.withWithout.players.length) q.set('p', r.filters.withWithout.players.join(','));
    q.set('m', r.filters.withWithout.mode);
  }
  if (r.filters.set) q.set('gs', r.filters.set);
  if (r.view === 'game' && r.team) q.set('t', r.team);
  if (r.view === 'game' && r.day) q.set('day', r.day);
  if (r.view === 'day') {
    if (r.team) q.set('t', r.team);
    if (r.day.noBlowouts) q.set('nb', '1');
  }
  if (r.view === 'team' && r.vs) q.set('vs', r.vs);
  if (r.view === 'leaders') {
    if (r.team) q.set('t', r.team);
    if (r.leaders.part === 'h2') q.set('part', 'h2');
    if (r.leaders.ot) q.set('ot', '1');
    if (r.leaders.sort !== 'min') q.set('sort', r.leaders.sort);
    if (r.leaders.only) q.set('lt', r.leaders.only);
    if (!r.leaders.noGarbage) q.set('gt', '1');
  }
  if (r.view === 'fullq4') {
    if (r.team) q.set('t', r.team);
    if (r.fullq4.threshold === '11') q.set('th', '11');
    if (r.fullq4.noBlowouts) q.set('nb', '1');
  }
  if (r.view === 'q4rest') {
    if (r.team) q.set('t', r.team);
    if (r.q4rest.only) q.set('lt', r.q4rest.only);
    if (r.q4rest.all) q.set('all', '1');
    if (r.q4rest.sort !== 'hits') q.set('sort', r.q4rest.sort);
    if (r.q4rest.flip) q.set('flip', '1');
    if (r.q4rest.pick) q.set('pl', r.q4rest.pick);
  }
  if ((r.view === 'leaders' && r.leaders.mine) || (r.view === 'fullq4' && r.fullq4.mine) || (r.view === 'q4rest' && r.q4rest.mine)) q.set('mine', '1');
  if (r.view === 'player' && r.show) q.set('show', r.show);
  if (r.view === 'player' && r.pattern) q.set('fc', formatPick(r.pattern));
  if (r.view === 'player' && r.compare) writeCompare(q, r.compare);
  if (r.view === 'help') {
    if (r.team) q.set('t', r.team);
    if (r.section) q.set('sec', r.section);
  }
  const qs = q.toString() ? `?${q.toString().replace(/%2C/g, ',')}` : '';
  if (r.view === 'help') return `/help${qs}`;
  if (r.view === 'player') return `/player/${r.team}/${r.player}${qs}`;
  if (r.view === 'playerName') return `/player${qs}`;
  if (r.view === 'leaders') return `/leaders${qs}`;
  if (r.view === 'fullq4') return `/fullq4${qs}`;
  if (r.view === 'q4rest') return `/q4rest${qs}`;
  if (r.view === 'day') return `/${qs}`;
  if (r.view === 'game') return `/${r.tab === 'q4' ? 'q4' : 'game'}/${r.game}${qs}`;
  return `/team${r.team ? `/${r.team}` : ''}${qs}`;
}

/** RK-20: the last team the visitor went to (Home's "Jump back in"; the team the Games / Averages places start on).
 * Kept when an address that names a team is opened or gone to, never when the app only tidies the address
 * (a replace), so looking around without picking a team keeps none. */
export const LAST_TEAM_KEY = 'rk.team';
function noteTeam(url: string) {
  const r = parse(url);
  const t = r.view === 'player' || r.view === 'game' || r.view === 'team' ? r.team : null;
  if (!t || !/^[A-Z]{3}$/.test(t)) return;
  try {
    localStorage.setItem(LAST_TEAM_KEY, t);
  } catch {
    // storage blocked: nothing is remembered
  }
}

export type Nav = (r: Route, opts?: { replace?: boolean }) => void;

/** The current address as the router reads it: path + query. An old hash link ("/#/game/1?t=ORL") is rewritten to
 * its new address first (no extra history entry), so everything after it only ever sees paths. */
export function here(): string {
  if (location.hash.startsWith('#/')) {
    const url = format(parse(location.hash));
    history.replaceState(history.state, '', url);
    expectUrl(url, 'replace');
    onUrlChange(url);
    return url;
  }
  return location.pathname + location.search;
}

const listeners = new Set<() => void>();

/** Go to an address of this app without loading a page (links, Go anywhere, the views' own navigation). */
export function navigate(url: string, how: 'push' | 'replace' = 'push', fromRouter = false) {
  const same = url === location.pathname + location.search;
  expectUrl(url, how);
  if (how === 'replace' || same) history.replaceState(history.state, '', url);
  else history.pushState(null, '', url);
  onUrlChange(url);
  if (how === 'push' && !same) noteTeam(url);
  // (the router's own nav has already set its state: no second render)
  if (!fromRouter) listeners.forEach((f) => f());
  dispatchEvent(new Event('rk:navigate'));
}

/** A plain left click on a link to another page of this app: no page load. Links elsewhere, new-tab links, files
 * and modified clicks are left to the browser. */
function onLinkClick(e: MouseEvent) {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
  if (!a || a.target || a.hasAttribute('download') || a.origin !== location.origin) return;
  if ((a.getAttribute('href') ?? '').startsWith('#')) return; // a jump inside the page
  if (/^\/(data|assets)\//.test(a.pathname) || /\.[a-z0-9]+$/i.test(a.pathname)) return; // a file
  e.preventDefault();
  navigate(a.pathname + a.search);
}

export function useRoute(): [Route, Nav] {
  const [route, setRoute] = useState(() => {
    const url = here();
    noteTeam(url);
    return parse(url);
  });
  useEffect(() => {
    const sync = () => setRoute(parse(here()));
    // back / forward, or an old hash link opened in this tab
    const moved = () => {
      const url = here();
      onUrlChange(url);
      setRoute(parse(url));
    };
    listeners.add(sync);
    addEventListener('popstate', moved);
    addEventListener('hashchange', moved);
    // capture: before any handler of the link itself (name links stop the click from reaching their row)
    document.addEventListener('click', onLinkClick, true);
    return () => {
      listeners.delete(sync);
      removeEventListener('popstate', moved);
      removeEventListener('hashchange', moved);
      document.removeEventListener('click', onLinkClick, true);
    };
  }, []);
  // Update state synchronously too, so a quick second change builds on the first one.
  return [
    route,
    (r, opts) => {
      setRoute(r);
      // replace: fix up the URL (e.g. "latest" → the game id) without adding a history entry.
      navigate(format(r), opts?.replace ? 'replace' : 'push', true);
    },
  ];
}
