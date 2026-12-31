// Always-visible game list (left sidebar of the main screen), laid out like a game log: every finished game of the
// team in the season, newest at top (RK-18), the next scheduled games dimmed above it. Click a row → that game;
// ↑ / ↓ while the list is focused → the row above / below.

import { HINTS, linkClick, OPEN_CHART } from '../app/hints.ts';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { remember } from '../app/hooks.ts';
import { teamName } from '../app/teams.ts';
import type { ScheduleTags } from '../domain/scheduleTags.ts';
import { TeamLogo } from './Headshot.tsx';
import { ScheduleChips, ScheduleLegend } from './ScheduleChips.tsx';
import { KeyQ } from './Legend.tsx';
import { helpHref } from '../app/help.ts';
import { BroadcastTags } from './GameBadge.tsx';
import type { CupRound } from '../domain/types.ts';
import { TeamLink } from './Links.tsx';
import { BoxScoreButton } from './GameLinks.tsx';
import { navigate } from '../app/route.ts';
import { shortDate } from '../app/labels.ts';
import { gameKind, KIND_TAG } from '../domain/gameSet.ts';
import { newestFirst } from '../app/listOrder.ts';
import { useWindowWidth } from '../app/phone.ts';
import { NOT_LOADED } from '../domain/notLoaded.ts';

export interface ListGame {
  id: string;
  date: string;
  team: string;
  teamId: number;
  opp: string;
  oppId: number;
  home: boolean;
  us: number;
  them: number;
  flagged: boolean;
  tags: ScheduleTags | undefined;
  tv?: string[] | undefined;
  cup?: CupRound | undefined;
  /** The schedule feed's own label (playoff round, game number), when it gave one. */
  label?: string | undefined;
}

/** How many not-yet-played games to show under the list. */
export const UPCOMING_GAMES = 3;

/** A scheduled game (no data yet): shown dimmed under the played games, not openable. */
export interface UpcomingGame {
  id: string;
  date: string;
  team: string;
  teamId: number;
  /** "" while a knockout opponent is still to be decided. */
  opp: string;
  oppId: number;
  home: boolean;
  status: 'scheduled' | 'live' | 'final' | 'unknown';
  label?: string;
  tags: ScheduleTags | undefined;
  tv?: string[] | undefined;
  cup?: CupRound | undefined;
}

/**
 * The panel's width (px): by default as wide as all its columns need, up to LIST_MAX_WIDTH (owner, 2026-12-15); it can
 * only be dragged narrower. Every column is sized
 * from its widest measured text in the list (the font is the system's, so widths differ between machines). RK-25:
 * after the score come four tag columns — back-to-back, busy stretch, TV / Cup, rest days — each as wide as its widest
 * tag, so tags line up down the list. Narrower than they all need, whole columns hide from the right (rest days first,
 * back-to-back last): a tag is shown whole or not at all, never cut. The minimum is what date | team | @/vs |
 * opponent | W/L need.
 */
export const LIST_MAX_WIDTH = 600;
/** RK-71: what the game beside the list keeps (its widest table fits in it); the list gives way first, tag
 * column by tag column. Small enough that the back-to-back marks stay at 1280 px (docs/NARROW.md: they never go). */
export const GAME_MIN_WIDTH = 780;
/** The page's sides and the gap between the list and the game. */
const AROUND = 48;
/** Used until the columns are measured. */
const FALLBACK = { min: 300, full: 500 };
/** Cell padding (4 + 4) + 1 px for rounding. */
const CELL_PAD = 9;
const WIDTH_KEY = 'rk.listWidth';
const clampWidth = (w: number, min: number, max: number) => Math.round(Math.min(max, Math.max(min, w)));
const savedWidth = () => {
  const w = Number(remember(WIDTH_KEY));
  return Number.isFinite(w) && w > 0 ? Math.round(w) : Infinity;
};

const MAIN_COLS = ['date', 'tm', 'at', 'opp', 'result'] as const;
/** The tag columns, left to right; they hide from the right as the list gets narrower. */
export const TAG_COLS = ['b2b', 'stretch', 'tv', 'rest'] as const;
type TagCol = (typeof TAG_COLS)[number];
type Col = (typeof MAIN_COLS)[number] | TagCol;

/** Which tag columns a game fills. */
function tagCols(g: { id: string; tags: ScheduleTags | undefined; tv?: string[] | undefined; cup?: CupRound | undefined }): Record<TagCol, boolean> {
  return {
    b2b: !!(g.tags?.b2b1 || g.tags?.b2b2),
    stretch: !!g.tags?.merged,
    tv: !!(g.tv?.length || g.cup || KIND_TAG[gameKind(g.id)]),
    rest: !!g.tags,
  };
}

interface Fit {
  /** Measured width per column, padding included (0 = nothing in that column). */
  w: Record<Col, number>;
  /** date | team | @/vs | opponent | W/L, + the panel's borders. */
  base: number;
  /** Everything. */
  full: number;
}

/** "Oct 21": the list is one season (named above it), so no year. */
const listDate = shortDate;

interface Props {
  /** Any order: drawn newest first. */
  games: ListGame[];
  /** Next scheduled games, any order: drawn above the played games, newest first. */
  upcoming?: UpcomingGame[];
  /** RK-47: played games with no data yet, any order: a line in their place in the list, not openable. */
  missing?: UpcomingGame[];
  selected: string | null;
  onSelect: (id: string) => void;
  season: string;
  onCollapse: () => void;
  /** Link to the matchup view for an upcoming game (Averages, this team vs that opponent, last 10). */
  matchupHref?: (opp: string) => string;
  /** Phone (RK-4): full width in the page, no drag-to-resize, no scroll box of its own; RK-25: tags on a second line. */
  phone?: boolean;
  /** RK-71: the list stands over the game, not beside it (half of a screen): it need not leave room. */
  over?: boolean;
}

const NONE: UpcomingGame[] = [];

export function GameList({ games, upcoming = [], missing = NONE, selected, onSelect, season, onCollapse, matchupHref, phone = false, over = false }: Props) {
  const [q, setQ] = useState('');
  const scroller = useRef<HTMLDivElement>(null);
  // Drag the right border to resize (narrower only); remembered; double-click or ↺ restores the default width.
  const table = useRef<HTMLTableElement>(null);
  const [fit, setFit] = useState<Fit | null>(null);
  const measured = useRef<{ key: string; w: number[] } | null>(null);
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return newestFirst(s ? games.filter((g) => g.opp.toLowerCase().includes(s) || teamName(g.opp).toLowerCase().includes(s)) : games);
  }, [games, q]);
  const next = useMemo(() => {
    const s = q.trim().toLowerCase();
    return newestFirst(s ? upcoming.filter((g) => g.opp && (g.opp.toLowerCase().includes(s) || teamName(g.opp).toLowerCase().includes(s))) : upcoming);
  }, [upcoming, q]);
  /** The played games as drawn: those with data and, in their place by date, those without yet. */
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return newestFirst<ListGame | UpcomingGame>([...shown, ...missing.filter((g) => !s || g.opp.toLowerCase().includes(s) || teamName(g.opp).toLowerCase().includes(s))]);
  }, [shown, missing, q]);
  // The tag columns some game of the list fills (an empty one is not drawn).
  const cols = useMemo(() => {
    const has = new Set<TagCol>();
    for (const g of [...games, ...upcoming]) for (const [c, on] of Object.entries(tagCols(g))) if (on) has.add(c as TagCol);
    return TAG_COLS.filter((c) => has.has(c));
  }, [games, upcoming]);
  const allCols: Col[] = [...MAIN_COLS, ...cols];
  const min = fit?.base ?? FALLBACK.min;
  const room = useWindowWidth() - AROUND - (over ? 0 : GAME_MIN_WIDTH);
  const max = Math.max(min, Math.min(LIST_MAX_WIDTH, fit?.full ?? FALLBACK.full, room));
  const [chosen, setWidth] = useState(savedWidth);
  const width = clampWidth(chosen, min, max);
  // How many tag columns fit, from the left (phone: all, on their own line).
  let shownTags = cols.length;
  if (!phone && fit) {
    let used = fit.base;
    shownTags = 0;
    for (const c of cols) {
      if (used + fit.w[c] > width) break;
      used += fit.w[c];
      shownTags++;
    }
  }
  const off = (c: Col) => (cols as readonly Col[]).indexOf(c) >= shownTags;
  // Measure each column's widest text (ranges ignore clipping and hidden cells), then size the columns from it.
  useLayoutEffect(() => {
    const t = table.current;
    // Nothing to measure yet (games still loading, or a filter with no match): keep the last fit.
    if (!t || !(rows.length + next.length)) return;
    const w = allCols.map(() => 0);
    const r = document.createRange();
    for (const tr of t.tBodies[0]?.rows ?? [])
      [...tr.cells].forEach((c, i) => {
        if (c.colSpan > 1 || !c.childNodes.length) return;
        r.selectNodeContents(c);
        const x = Math.ceil(r.getBoundingClientRect().width);
        if (x > 0) w[i] = Math.max(w[i]!, x + CELL_PAD);
      });
    // A measurement can only come out short (clipped text), never long: for the same rows, widths only grow.
    const key = `${allCols.join()}|${rows.map((g) => g.id).join()}|${next.map((g) => g.id).join()}`;
    const prev = measured.current?.key === key ? measured.current.w : null;
    const ws = w.map((x, i) => Math.max(x, prev?.[i] ?? 0));
    measured.current = { key, w: ws };
    const byCol = Object.fromEntries(allCols.map((c, i) => [c, ws[i]!])) as Record<Col, number>;
    for (const c of TAG_COLS) byCol[c] ??= 0;
    const base = MAIN_COLS.reduce((a, c) => a + byCol[c], 0) + 2; // + the panel's borders
    const nextFit: Fit = { w: byCol, base, full: base + cols.reduce((a, c) => a + byCol[c], 0) };
    setFit((f) => (f && f.base === nextFit.base && f.full === nextFit.full && allCols.every((c) => f.w[c] === byCol[c]) ? f : nextFit));
  });
  // As wide as it may be here = no choice of his own: a bigger window then gives it more (RK-71).
  const setSaved = (w: number) => {
    const c = clampWidth(w, min, max);
    setWidth(c < max ? c : Infinity);
    remember(WIDTH_KEY, c < max ? String(c) : '');
  };
  const startDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const x0 = e.clientX;
    const w0 = width;
    const handle = e.currentTarget;
    handle.setPointerCapture(e.pointerId);
    document.body.classList.add('gl-resizing');
    const move = (ev: PointerEvent) => setWidth(clampWidth(w0 + ev.clientX - x0, min, max));
    const up = (ev: PointerEvent) => {
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', up);
      handle.removeEventListener('pointercancel', up);
      document.body.classList.remove('gl-resizing');
      setSaved(w0 + ev.clientX - x0);
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', up);
    handle.addEventListener('pointercancel', up);
  };
  // Keep the selected row in view (on load, on selection change, after filtering) — scrolls the list only.
  useEffect(() => {
    const box = scroller.current;
    const row = box?.querySelector<HTMLElement>('tr[aria-selected=true]');
    if (!box || !row) return;
    const head = box.querySelector('thead')?.getBoundingClientRect().height ?? 0;
    const bottom = row.offsetTop + row.offsetHeight;
    // The latest game: show the rows above it too (upcoming, not loaded yet), as far as they fit with it in view.
    const firstUp = box.querySelector<HTMLElement>('tbody tr');
    const top = selected === shown[0]?.id && firstUp ? Math.max(firstUp.offsetTop - head, bottom - box.clientHeight) : row.offsetTop - head;
    if (top < box.scrollTop) box.scrollTop = top;
    else if (bottom > box.scrollTop + box.clientHeight) box.scrollTop = bottom - box.clientHeight;
  }, [selected, shown, rows, next]);
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    const i = shown.findIndex((g) => g.id === selected);
    const next = i < 0 ? shown.at(e.key === 'ArrowUp' ? -1 : 0) : shown[i + (e.key === 'ArrowUp' ? -1 : 1)];
    if (next) onSelect(next.id);
  };
  /** The tag cells of a row, one per tag column, in column order. */
  const tagCells = (g: ListGame | UpcomingGame) =>
    cols.map((c) => (
      <td key={c} className={`gl-k gl-k-${c}${c === 'rest' ? ' rest-days' : ''}${off(c) ? ' gl-off' : ''}`} data-col={c} data-testid={c === 'rest' ? 'list-rest' : undefined}>
        {c === 'b2b' && <ScheduleChips tags={g.tags} stretch={false} rest={false} />}
        {c === 'stretch' && <ScheduleChips tags={g.tags} b2b={false} rest={false} />}
        {c === 'tv' && <BroadcastTags tv={g.tv} cup={g.cup} id={g.id} label={'label' in g ? g.label : undefined} />}
        {c === 'rest' && <ScheduleChips tags={g.tags} chips={false} />}
      </td>
    ));
  const rowClass = (g: ListGame | UpcomingGame) => (Object.values(tagCols(g)).some(Boolean) ? '' : ' gl-notag');
  const colWidth = (c: Col) => (fit ? (off(c) ? 0 : fit.w[c]) : undefined);
  const tableWidth = fit && !phone ? allCols.reduce((a, c) => a + (colWidth(c) ?? 0), 0) : undefined;
  const vars = fit ? Object.fromEntries(allCols.map((c) => [`--w-${c}`, `${fit.w[c]}px`])) : {};
  return (
    <aside
      className={`gl${phone ? ' gl-phone' : ''}`}
      data-testid="game-list"
      style={{ ...vars, ...(phone ? {} : { width }) } as React.CSSProperties}
      data-min={min}
      data-max={max}
      data-full={fit?.full ?? ''}
      data-tag-cols={cols.slice(0, shownTags).join(' ')}
    >
      {!phone && <div
        className="gl-resize"
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize the game list (double-click: default width)"
        title="Drag to resize · double-click for the default width"
        aria-valuenow={width}
        aria-valuemin={min}
        aria-valuemax={max}
        onPointerDown={startDrag}
        onDoubleClick={() => setSaved(max)}
        data-testid="list-resize"
      />}
      <div className="gl-top">
        <div className="gl-bar">
          <input
            className="gl-search"
            type="search"
            placeholder="Opponent (BOS, Celtics)"
            aria-label="Filter by opponent"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          {!phone && width < max && (
            <button className="gl-collapse" onClick={() => setSaved(max)} title="Default width" data-click={HINTS ? 'give the list its usual width back' : undefined} aria-label="Restore the default width" data-testid="list-reset">
              ↔
            </button>
          )}
          <button className="gl-collapse" onClick={onCollapse} title="Hide the game list" aria-label="Hide the game list" data-testid="list-collapse">
            ⟨
          </button>
        </div>
        <KeyQ question="What do the tags mean" testId="tag-key">
          <ScheduleLegend help={false} />
          <a className="key-more" href={helpHref('schedule')} data-testid="tag-key-help">
            More: “Schedule tags” in How to read this
          </a>
        </KeyQ>
      </div>
      <div className="gl-scroll" ref={scroller} tabIndex={0} onKeyDown={onKey} aria-label="Games (↑ ↓ to move)" data-testid="game-list-rows">
        <table className="gl-table" ref={table} style={tableWidth ? { width: tableWidth } : undefined}>
          <colgroup>
            {allCols.map((c) => (
              <col key={c} className={`gl-c-${c}`} style={colWidth(c) === undefined ? undefined : { width: colWidth(c) }} />
            ))}
          </colgroup>
          <thead>
            <tr>
              <th>DATE</th>
              <th>TM</th>
              <th />
              <th>OPP</th>
              <th />
              {cols.map((c) => (
                <th key={c} className={`gl-k${off(c) ? ' gl-off' : ''}`} />
              ))}
            </tr>
          </thead>
          <tbody>
            {next.map((g, i) => (
              <tr
                key={g.id}
                className={`gl-upcoming${i === next.length - 1 ? ' last' : ''}${g.opp && matchupHref ? ' open' : ''}${rowClass(g)}`}
                title={
                  (g.status === 'live' ? 'In progress. The chart appears about an hour after the game ends' : 'Not played yet') +
                  (g.opp && matchupHref ? `. Click for the matchup: ${g.team} vs ${g.opp}, last 10 games.` : '')
                }
                onClick={() => g.opp && matchupHref && navigate(matchupHref(g.opp))}
                data-click={HINTS && g.opp && matchupHref ? linkClick(matchupHref(g.opp)) : undefined}
                data-testid="upcoming-row"
                data-id={g.id}
                data-opp={g.opp}
              >
                <td className="gl-date-future gl-c1">
                  {g.opp && matchupHref ? (
                    <a className="gl-date-future" href={matchupHref(g.opp)} onClick={(e) => e.stopPropagation()} data-testid="upcoming-matchup">
                      {listDate(g.date)}
                    </a>
                  ) : (
                    listDate(g.date)
                  )}
                </td>
                <td className="gl-team gl-tm">
                  <TeamLogo teamId={g.teamId} tri={g.team} />
                  <TeamLink team={g.team} season={season}>
                    {g.team}
                  </TeamLink>
                </td>
                <td className="muted gl-at">{g.home ? 'vs' : '@'}</td>
                <td className="gl-team gl-opp">
                  {g.opp ? (
                    <>
                      <TeamLogo teamId={g.oppId} tri={g.opp} />
                      <TeamLink team={g.opp} season={season}>
                        {g.opp}
                      </TeamLink>
                    </>
                  ) : (
                    <span className="muted">TBD</span>
                  )}
                </td>
                <td className="gl-result-future" data-testid="upcoming-status">
                  {g.status === 'live' ? 'live' : 'upcoming'}
                </td>
                {tagCells(g)}
              </tr>
            ))}
            {rows.map((g) => {
              if (!('us' in g))
                return (
                  <tr key={g.id} className="gl-missing" data-testid="missing-row" data-id={g.id} data-opp={g.opp}>
                    <td className="gl-c1">{listDate(g.date)}</td>
                    <td className="gl-team gl-tm">
                      <TeamLogo teamId={g.teamId} tri={g.team} />
                      <TeamLink team={g.team} season={season}>
                        {g.team}
                      </TeamLink>
                    </td>
                    <td className="muted gl-at">{g.home ? 'vs' : '@'}</td>
                    <td className="gl-team gl-opp">
                      <TeamLogo teamId={g.oppId} tri={g.opp} />
                      <TeamLink team={g.opp} season={season}>
                        {g.opp}
                      </TeamLink>
                    </td>
                    <td className="gl-missing-text" colSpan={1 + cols.length}>
                      <span className="not-loaded">{NOT_LOADED}</span>
                    </td>
                  </tr>
                );
              const won = g.us > g.them;
              return (
                <tr
                  key={g.id}
                  className={rowClass(g).trim() || undefined}
                  aria-selected={g.id === selected}
                  onClick={() => onSelect(g.id)}
                  data-click={HINTS ? OPEN_CHART : undefined}
                  data-testid="list-row"
                  data-id={g.id}
                  data-opp={g.opp}
                >
                  <td className="gl-c1">
                    <a
                      className="gl-date"
                      href={`#/game/${g.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onSelect(g.id);
                      }}
                    >
                      {listDate(g.date)}
                    </a>
                  </td>
                  <td className="gl-team gl-tm">
                    <TeamLogo teamId={g.teamId} tri={g.team} />
                    <TeamLink team={g.team} season={season}>
                      {g.team}
                    </TeamLink>
                  </td>
                  <td className="muted gl-at">{g.home ? 'vs' : '@'}</td>
                  <td className="gl-team gl-opp">
                    <TeamLogo teamId={g.oppId} tri={g.opp} />
                    <TeamLink team={g.opp} season={season}>
                      {g.opp}
                    </TeamLink>
                  </td>
                  <td className={`gl-result ${won ? 'win' : 'loss'}`} data-testid="list-result">
                    {won ? 'W' : 'L'} {g.us}–{g.them}
                    {g.flagged && (
                      <span className="gp-flag" title="This game has a data note" data-testid="flag">
                        {' '}
                        ⚠
                      </span>
                    )}
                    {/* RK-41 (private site) */}
                    <BoxScoreButton inList date={g.date} away={g.home ? g.opp : g.team} home={g.home ? g.team : g.opp} />
                  </td>
                  {tagCells(g)}
                </tr>
              );
            })}
            {!rows.length && !next.length && (
              <tr>
                <td colSpan={allCols.length} className="muted gl-empty">
                  No games against “{q}”.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </aside>
  );
}
