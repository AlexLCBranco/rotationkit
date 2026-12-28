// "Go anywhere" (RK-8, NAV_PATTERN.md §1), always at the right of the header: the button, Ctrl+K or "/" opens it from
// anywhere (not while typing in another field). Places and teams ("bos", "celtics averages") first, then players:
// case- and accent-insensitive, any part of the name, initials ("sga"); up to 8 players (headshot, name, team), the
// selected season's first. ↑/↓ move, Enter opens, Esc closes; the mouse works too. Empty: (private site) the starred players, then the last 5 players opened.
// A player → his page for that season (most recent team), current filters kept.

import { HINTS } from '../app/hints.ts';
import { TipQ } from './HelpLink.tsx';
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { loadPlayers } from '../app/data.ts';
import { useAsync } from '../app/hooks.ts';
import { playerHref } from '../app/links.ts';
import { goFind, type GoEntry } from '../app/nav.ts';
import { format, navigate, type Route } from '../app/route.ts';
import { recentPlayers } from '../app/recent.ts';
import { searchPlayers, type PlayerIndexEntry, type SearchHit } from '../domain/players.ts';
import { Headshot } from './Headshot.tsx';
import { useLinkContext } from './Links.tsx';
import { MINE, stars } from '../app/watch.ts';
import { Star } from './Mine.tsx';

export const SEARCH_LIMIT = 8;

/** True when the key goes to a text field (or a select) the user is typing in. */
const typing = (t: EventTarget | null) => {
  const el = t as HTMLElement | null;
  return !!el && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));
};

/** The search itself (box contents, results, keys), shared by the header's dialog and Home's big box (RK-20). */
function useGoSearch(entries: GoEntry[], nav: (r: Route) => void, onDone: () => void) {
  const ctx = useLinkContext();
  const seasons = ctx?.seasons ?? [];
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const [recent, setRecent] = useState(recentPlayers);
  // The indexes are small (~20 KB per season): loaded once, so typing is instant.
  const index = useAsync(async () => Object.fromEntries(await Promise.all(seasons.map(async (s) => [s, await loadPlayers(s)] as const))) as Record<string, PlayerIndexEntry[]>, [seasons]);
  const season = ctx?.season ?? seasons[seasons.length - 1]!;
  const places = useMemo(() => goFind(entries, q), [entries, q]);
  // RK-58 (private site): with an empty box his starred players come first (names from the indexes, newest season first)
  const ids = stars.use();
  const mine: SearchHit[] = useMemo(() => {
    if (!MINE || index.status !== 'ok') return [];
    const newest = Object.keys(index.value).sort().reverse();
    return ids.flatMap((id) => {
      for (const s of newest) {
        const e = index.value[s]!.find((x) => x[0] === id);
        if (e) return [{ id, name: e[1], teams: e[2], season: s }];
      }
      return [];
    });
  }, [index, ids]);
  const hits: SearchHit[] = useMemo(() => {
    if (!q.trim()) return [...mine, ...recent.filter((r) => !mine.some((m) => m.id === r.id)).map((r) => ({ id: r.id, name: r.name, teams: [r.team], season: r.season }))];
    return index.status === 'ok' ? searchPlayers(index.value, q, season, SEARCH_LIMIT) : [];
  }, [q, index, season, recent, mine]);
  useEffect(() => setActive(0), [q]);
  const href = (h: SearchHit) => (ctx ? playerHref(ctx, { id: h.id, team: h.teams[h.teams.length - 1]!, season: h.season }) : '#');
  const done = () => {
    setQ('');
    onDone();
  };
  const go = (h: SearchHit) => {
    const to = href(h);
    done();
    navigate(to);
  };
  const goPlace = (e: GoEntry) => {
    done();
    nav(e.route);
  };
  const n = places.length + hits.length;
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      done();
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (n) setActive((a) => (a + (e.key === 'ArrowDown' ? 1 : n - 1)) % n);
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (active < places.length) goPlace(places[active]!);
      else if (hits[active - places.length]) go(hits[active - places.length]!);
    }
  };
  return { ctx, q, setQ, active, setActive, places, hits, starred: q.trim() ? 0 : mine.length, n, index, season, href, go, goPlace, onKeyDown, refresh: () => setRecent(recentPlayers()) };
}

type GoSearch = ReturnType<typeof useGoSearch>;

/** The list under the box: places and teams, then players (or the last players opened when the box is empty). */
function GoResults({ s, id, testId = 'search-results' }: { s: GoSearch; id: string; testId?: string }) {
  const { q, places, hits, starred, active, setActive, n, index, season } = s;
  return (
    <ul className="psearch-list" id={id} role="listbox" data-testid={testId} data-mode={q.trim() ? 'search' : 'recent'}>
      {!q.trim() && hits.length > 0 && <li className="psearch-head muted">{starred ? 'My players' : 'Recently opened'}</li>}
      {places.map((e, i) => (
        <li key={`${e.kind}|${e.label}`} id={`${id}-${i}`} role="option" aria-selected={i === active}>
          <a
            className={`psearch-item${i === active ? ' active' : ''}`}
            href={format(e.route)}
            onMouseEnter={() => setActive(i)}
            onMouseDown={(ev) => ev.preventDefault()}
            onClick={(ev) => {
              if (ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.button !== 0) return;
              ev.preventDefault();
              s.goPlace(e);
            }}
            data-testid="go-item"
          >
            <span className="psearch-name">{e.label}</span>
            <span className="psearch-team muted">{e.kind}</span>
          </a>
        </li>
      ))}
      {hits.map((h, k) => {
        const i = places.length + k;
        const team = h.teams[h.teams.length - 1]!;
        return (
          <Fragment key={h.id}>
          {starred > 0 && k === starred && <li className="psearch-head muted">Recently opened</li>}
          <li id={`${id}-${i}`} role="option" aria-selected={i === active} className={MINE ? 'psearch-row' : undefined}>
            <a
              className={`psearch-item${i === active ? ' active' : ''}`}
              href={s.href(h)}
              onMouseEnter={() => setActive(i)}
              onMouseDown={(ev) => ev.preventDefault()}
              onClick={(e) => {
                if (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
                e.preventDefault();
                s.go(h);
              }}
              data-testid="search-result"
              data-player={h.id}
              data-team={team}
              data-season={h.season}
            >
              <Headshot id={h.id} name={h.name} />
              <span className="psearch-name">{h.name}</span>
              <span className="psearch-team">
                {team}
                {h.teams.length > 1 && <span className="muted"> · was {h.teams.slice(0, -1).reverse().join(', ')}</span>}
                {h.season !== season && <span className="muted"> · {h.season}</span>}
              </span>
            </a>
            {MINE && <Star id={h.id} name={h.name} />}
          </li>
          </Fragment>
        );
      })}
      {q.trim() && !n && <li className="psearch-empty muted">{index.status === 'loading' ? 'Loading players…' : `Nothing matches “${q.trim()}”.`}</li>}
      {!q.trim() && !hits.length && <li className="psearch-empty muted">Type a player, a team or a place.</li>}
    </ul>
  );
}

export function GoAnywhere({ entries, nav }: { entries: GoEntry[]; nav: (r: Route) => void }) {
  const [open, setOpen] = useState(false);
  const s = useGoSearch(entries, nav, () => setOpen(false));
  const { refresh } = s;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const slash = e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey;
      const ctrlK = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k';
      if (!slash && !ctrlK) return;
      if (typing(e.target)) return;
      e.preventDefault();
      refresh();
      setOpen(true);
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!s.ctx) return null;
  const close = () => {
    setOpen(false);
    s.setQ('');
  };
  return (
    <>
      <button
        type="button"
        className="rk-go-btn"
        onClick={() => {
          refresh();
          setOpen(true);
        }}
        aria-label="Go anywhere (Ctrl+K)"
        title="Go anywhere: a player, a team, a place (Ctrl+K or /)"
        data-click={HINTS ? 'open the search' : undefined}
        data-testid="go-anywhere"
      >
        <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
          <circle cx="6.8" cy="6.8" r="4.6" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <path d="M10.3 10.3l3.9 3.9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
        <span className="rk-go-text">Go anywhere</span>
        <kbd className="rk-go-kbd">Ctrl K</kbd>
      </button>
      {open && (
        <div className="rk-go-shade" onPointerDown={(e) => e.target === e.currentTarget && close()}>
          <div className="rk-go psearch" role="dialog" aria-label="Go anywhere" data-testid="player-search">
            <input
              autoFocus
              type="search"
              className="rk-go-input psearch-input"
              placeholder='A player, a team ("bos"), a place…'
              aria-label="Go anywhere: a player, a team or a place"
              aria-expanded="true"
              aria-controls="psearch-list"
              aria-activedescendant={s.n ? `psearch-list-${s.active}` : undefined}
              role="combobox"
              autoComplete="off"
              spellCheck={false}
              value={s.q}
              onChange={(e) => s.setQ(e.target.value)}
              onKeyDown={s.onKeyDown}
              data-testid="search-input"
            />
            <GoResults s={s} id="psearch-list" />
          </div>
        </div>
      )}
    </>
  );
}

/** RK-20: Home's big "Find a player or team" box. The same search as Go anywhere; the results hang under the box
 * while it has text. */
export function HomeSearch({ entries, nav, phone = false, says }: { entries: GoEntry[]; nav: (r: Route) => void; phone?: boolean; /** RK-62 (private site): its name is the page's heading, with these words behind a "?". */ says?: string }) {
  const [focused, setFocused] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const s = useGoSearch(entries, nav, () => input.current?.blur());
  if (!s.ctx) return null;
  const open = focused && !!s.q.trim();
  return (
    <div className="home-search" data-testid="home-search">
      {says ? (
        <h1 className="home-search-label">
          <label htmlFor="home-search-input">Find a player or team</label> <TipQ text={says} testId="site-note" />
        </h1>
      ) : (
        <label className="home-search-label" htmlFor="home-search-input">
          Find a player or team
        </label>
      )}
      <input
        ref={input}
        id="home-search-input"
        type="search"
        className="home-search-input"
        placeholder={phone ? 'Type a name, like Boston' : 'Type a name, like Jalen Johnson or Boston'}
        role="combobox"
        aria-expanded={open}
        aria-controls="home-search-list"
        aria-activedescendant={open && s.n ? `home-search-list-${s.active}` : undefined}
        autoComplete="off"
        spellCheck={false}
        value={s.q}
        onChange={(e) => s.setQ(e.target.value)}
        onKeyDown={s.onKeyDown}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        data-testid="home-search-input"
      />
      {open && (
        <div className="home-search-drop psearch">
          <GoResults s={s} id="home-search-list" testId="home-search-results" />
        </div>
      )}
    </div>
  );
}
