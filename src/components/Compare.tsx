// RK-69 (private site): the player page with a second half under the first, on one clock scale: another player, the same
// player with other filters, or one of his games over what he usually does. Between them one line says what is different.

import { useMemo, useState, type ReactNode } from 'react';
import { loadPlayers } from '../app/data.ts';
import { COMPARE_LINE, COMPARE_NIGHT, COMPARE_USUAL } from '../app/explain.ts';
import { HINTS, OPEN_CHART } from '../app/hints.ts';
import { useAsync } from '../app/hooks.ts';
import { formatMin, shortDate } from '../app/labels.ts';
import { carryFilters } from '../app/links.ts';
import { usePhone, useTapOutside } from '../app/phone.ts';
import { format, type Compare, type Route } from '../app/route.ts';
import { stintLines, type NumberKey } from '../app/stintWords.ts';
import { differences, gameSide, usualSide, type CompareNames, type CompareSide } from '../domain/compare.ts';
import { TEAM_PATTERN, USUAL } from '../domain/config.ts';
import { DEFAULT_FILTERS, typicalStints, withSet, type Filters as F } from '../domain/patterns.ts';
import { searchPlayers, type SearchHit } from '../domain/players.ts';
import { PARTS, partAverage, partStints, satTheRest, secondsIn, type ShowPart } from '../domain/showPart.ts';
import { stintLineOf } from '../domain/stintLine.ts';
import { periodEnd, REG_PERIODS } from '../domain/time.ts';
import type { Stint } from '../domain/types.ts';
import { AxisLabels, ZoomAxis } from './Axis.tsx';
import { SHOWS } from './Filters.tsx';
import { Headshot } from './Headshot.tsx';
import { TipQ } from './HelpLink.tsx';
import { PlayerLink, TeamLink } from './Links.tsx';
import { PlayerBar } from './PlayerBar.tsx';
import { loadPlayerGames, playerSelection, type PlayerData, type PlayerSelection } from './PlayerGames.tsx';
import { SelectionSummary, withoutWW } from './SelectionSummary.tsx';
import { StintPop } from './StintPop.tsx';
import { clockAt, StintBars } from './Stints.tsx';

type PlayerRoute = Extract<Route, { view: 'player' }>;
type Nav = (r: Route) => void;

/** The page as it was when "Compare" was clicked: "Close compare" goes back to it. */
let before: PlayerRoute | null = null;

export function CompareButton({ route, nav }: { route: PlayerRoute; nav: Nav }) {
  return (
    <button
      type="button"
      className="pb-reset"
      title="Put a second set of bars under this one: another player, himself in other games, or one game next to his usual"
      data-click={HINTS ? 'open a second half to compare with' : undefined}
      data-testid="compare-open"
      onClick={() => {
        before = route;
        nav({ ...route, compare: { with: 'player', who: null } });
      }}
    >
      Compare
    </button>
  );
}

function closed(route: PlayerRoute): PlayerRoute {
  if (before && before.player === route.player && before.team === route.team && before.season === route.season) return before;
  const { compare: _, ...rest } = route;
  return rest;
}

const WAYS: [Compare['with'], string][] = [
  ['player', 'Another player'],
  ['self', 'Same player, another stretch'],
  ['game', 'One game against his usual'],
];

interface Props {
  /** The first half: him with the page's filters. */
  c: PlayerSelection;
  data: PlayerData;
  season: string;
  route: PlayerRoute;
  compare: Compare;
  nav: Nav;
  settings: ReactNode;
  barPoints: boolean;
  off?: NumberKey[] | undefined;
}

export function CompareView(p: Props) {
  const { c, data, season, route, compare, nav, settings, barPoints, off } = p;
  const { team, player, filters, show } = route;
  const set = filters.set ?? 'regular';
  const to = (patch: Partial<PlayerRoute>) => nav({ ...route, season, ...patch });

  // his games to pick one from, newest first
  const his = useMemo(() => playerSelection(data, season, team, player, withSet(DEFAULT_FILTERS, set)).rows.filter((r) => r.played && r.stints.length).reverse(), [data, season, team, player, set]);
  const night = compare.with === 'game' ? (his.find((r) => r.gameId === compare.game) ?? his[0]) : undefined;

  // The second half's player and filters. Another player has the first half's filters until his own are changed.
  const who = compare.with === 'player' ? compare.who : { team, player };
  const own = compare.with === 'game' ? undefined : compare.filters;
  const second = useMemo(() => withSet(own ?? (who ? carryFilters({ season, filters, team }, who.team) : filters), set), [own, who?.team, season, filters, team, set]); // eslint-disable-line react-hooks/exhaustive-deps
  const other = useAsync(async () => (compare.with === 'player' && who ? loadPlayerGames(season, who.team, who.player) : null), [compare.with, who?.team, who?.player, season]);
  const under = useMemo(() => {
    if (compare.with === 'self') return playerSelection(data, season, team, player, second);
    if (compare.with === 'game') return night ? playerSelection({ ...data, games: data.games.filter((g) => g.id !== night.gameId) }, season, team, player, filters) : null;
    return who && other.status === 'ok' && other.value ? playerSelection(other.value, season, who.team, who.player, second) : null;
  }, [compare.with, data, season, team, player, second, filters, night?.gameId, other, who?.team, who?.player]); // eslint-disable-line react-hooks/exhaustive-deps

  const nightGame = night && data.games.find((g) => g.id === night.gameId);
  // one scale for both halves: as many overtimes as the longest game in either
  const periods = Math.max(REG_PERIODS, compare.with === 'game' ? (nightGame?.periods ?? 0) : Math.max(c.periods, under?.periods ?? 0));
  const part = show && PARTS[show];

  const minutes = (x: PlayerSelection, id: number, t: string) => (part ? partAverage(x.sel.games, id, t, part.from, part.to) : (x.avg?.min ?? null));
  const nameOf = (x: PlayerSelection, id: number) => x.names.get(id) ?? x.fullName;
  let line: string[] | null = null;
  if (under && who) {
    const bottom = usualSide(minutes(under, who.player, who.team), under.boxes);
    let top: CompareSide = usualSide(minutes(c, player, team), c.boxes);
    if (night && nightGame) top = gameSide(nightGame, player, team, filters.blowout, part ? secondsIn(night.stints, part.from, part.to) : secondsIn(night.stints, 0, Infinity));
    const short: [string, string] = [nameOf(c, player), nameOf(under, who.player)];
    const names: CompareNames = compare.with === 'player' ? { with: 'player', names: short[0] === short[1] ? [c.fullName, under.fullName] : short } : { with: compare.with };
    line = differences(top, bottom, names, part?.periods, part?.words);
  }

  const rows = { periods, show, barPoints, off, nav, season };
  const firstBar = <PlayerBar noShow filters={filters} teammates={c.teammates} onChange={(s) => to({ filters: s.filters })} />;
  const summary = (x: PlayerSelection, f: F, onFilters: (f: F) => void) => <SelectionSummary short sel={x.sel} missing={x.noData.length} names={x.names} seasons={[]} onClearWW={() => onFilters(withoutWW(f))} />;
  const setSecond = (f: F) => {
    if (compare.with !== 'game') to({ compare: { ...compare, filters: f } });
  };
  const pickWay = (w: Compare['with']) =>
    to({
      compare: w === 'player' ? { with: w, who: null } : w === 'game' ? { with: w, game: his[0]?.gameId ?? null } : { with: w, filters: { ...filters, window: filters.window === 'season' ? 5 : 'season' } },
    });

  return (
    <div className="cmp" data-testid="compare">
      <div className="cmp-top">
        <div className="pb-group" role="group" aria-label="Compare with" data-testid="compare-with">
          <span className="pb-label">Compare with</span>
          <div className="seg">
            {WAYS.map(([w, text]) => (
              <button key={w} type="button" aria-pressed={compare.with === w} onClick={() => compare.with !== w && pickWay(w)}>
                {text}
              </button>
            ))}
          </div>
        </div>
        <div className="pb-group" role="group" aria-label="Show" data-testid="bar-show">
          <span className="pb-label">Show, in both halves</span>
          <div className="seg">
            {SHOWS.map(([s, text, tip]) => (
              <button key={text} type="button" aria-pressed={show === s} title={tip} onClick={() => show !== s && to({ show: s })}>
                {text}
              </button>
            ))}
          </div>
        </div>
        <div className="pb-end">
          {settings}
          <button type="button" className="pb-reset" onClick={() => nav(closed({ ...route, season }))} data-click={HINTS ? 'go back to the page as it was' : undefined} data-testid="compare-close">
            Close compare
          </button>
        </div>
      </div>

      <section className="cmp-half" data-testid="compare-half" data-half="1">
        {compare.with === 'game' ? (
          <>
            <h2 className="cmp-head">That night</h2>
            {night ? (
              <>
                <GamePick games={his} picked={night} onPick={(game) => to({ compare: { with: 'game', game } })} />
                <Bars {...rows} c={c} data={data} player={player} team={team} only={night} />
              </>
            ) : (
              <p className="muted">He has not played a game here yet.</p>
            )}
          </>
        ) : (
          <>
            {compare.with === 'self' ? <h2 className="cmp-head">On top</h2> : <Who id={player} name={c.fullName} team={team} />}
            {firstBar}
            {summary(c, filters, (f) => to({ filters: f }))}
            <Bars {...rows} c={c} data={data} player={player} team={team} />
          </>
        )}
      </section>

      {line && (
        <p className="cmp-diff" data-testid="compare-diff">
          <strong>
            What is different <TipQ text={COMPARE_LINE} testId="compare-note" />
          </strong>{' '}
          {line.map((x) => (
            <span key={x}>{x}</span>
          ))}
        </p>
      )}

      <section className="cmp-half" data-testid="compare-half" data-half="2">
        {compare.with === 'game' ? (
          <h2 className="cmp-head">
            His usual <TipQ text={COMPARE_NIGHT} />
          </h2>
        ) : compare.with === 'self' ? (
          <h2 className="cmp-head">Below</h2>
        ) : (
          <>
            {who && under && <Who id={who.player} name={under.fullName} team={who.team} />}
            <PlayerPick season={season} not={player} again={!!who} onPick={(h) => to({ compare: { with: 'player', who: { team: h.teams.at(-1)!, player: h.id }, ...(own ? { filters: h.teams.at(-1) === who?.team ? own : withoutWW(own) } : {}) } })} />
          </>
        )}
        {compare.with === 'game' ? firstBar : who && <PlayerBar noShow filters={second} {...(under ? { teammates: under.teammates } : {})} onChange={(s) => setSecond(s.filters)} />}
        {compare.with === 'player' && who && other.status === 'loading' && <p className="muted">Loading…</p>}
        {compare.with === 'player' && other.status === 'error' && <p className="error">Could not load his games: {other.error}</p>}
        {under && who && (
          <>
            {summary(under, compare.with === 'game' ? filters : second, compare.with === 'game' ? (f) => to({ filters: f }) : setSecond)}
            <Bars {...rows} c={under} data={compare.with === 'player' && other.status === 'ok' && other.value ? other.value : data} player={who.player} team={who.team} usualOnly={compare.with === 'game'} />
          </>
        )}
      </section>
    </div>
  );
}

const Who = ({ id, name, team }: { id: number; name: string; team: string }) => (
  <h2 className="cmp-head">
    <Headshot id={id} name={name} />{' '}
    <PlayerLink id={id} team={team}>
      {name}
    </PlayerLink>{' '}
    <TeamLink team={team} className="muted">
      {team}
    </TeamLink>
  </h2>
);

/** Rows shown before "Show all": both halves stay near each other. */
const FIRST_ROWS = 5;

interface BarsProps {
  c: PlayerSelection;
  data: PlayerData;
  player: number;
  team: string;
  season: string;
  /** The scale: both halves have the same. */
  periods: number;
  show?: ShowPart | undefined;
  barPoints: boolean;
  off?: NumberKey[] | undefined;
  nav: Nav;
  /** Only this game's bars. */
  only?: PlayerSelection['rows'][number];
  /** Only his usual bars, no games. */
  usualOnly?: boolean;
}

/** One half's bars: his usual stretches, then his games, newest first. */
function Bars({ c, data, player, team, season, periods, show, barPoints, off, nav, only, usualOnly = false }: BarsProps) {
  const phone = usePhone();
  const [all, setAll] = useState(false);
  const [pop, setPop] = useState<{ el: Element; key: string; stint: Stint; lines: string[]; opens: boolean } | null>(null);
  useTapOutside(!!pop, () => [pop?.el], () => setPop(null));
  const part = show && PARTS[show];
  const total = part ? part.to : periodEnd(periods);
  const track = { total, periods: part ? REG_PERIODS : periods, labels: true, big: !phone, ...(part ? { from: part.from } : {}), onLeave: () => setPop(null) };
  const played = useMemo(() => c.rows.filter((r) => r.played && r.stints.length).reverse(), [c]);
  const usual = useMemo(() => typicalStints(c.sel, player).filter((s) => s.end - s.start >= TEAM_PATTERN.minBarSeconds).map((s): Stint => [s.start, s.end, 0]), [c, player]);
  const usualShown = useMemo(() => (show ? partStints(usual, null, show).stints : usual), [usual, show]);
  const rows = only ? [only] : usualOnly ? [] : all ? played : played.slice(0, FIRST_ROWS);
  const min = c.avg && (part ? partAverage(c.sel.games, player, team, part.from, part.to) : c.avg.min);
  const usualWords = (s: Stint) => `Usually on the court: ${clockAt(s[0], true)} → ${clockAt(s[1], false)}`;
  if (!only && !played.length) return <p className="muted">He played no game in this selection.</p>;
  return (
    <>
      {pop && <StintPop over={pop.el} lines={pop.lines} click={HINTS && !phone && pop.opens ? OPEN_CHART : null} />}
      <div className="grid cmp-grid" data-testid="compare-grid">
        <div className="gh name">{usualOnly ? '' : 'Game'}</div>
        <div className="gh strip">{part ? <ZoomAxis periods={part.periods} /> : <AxisLabels periods={periods} />}</div>
        <div className="gh num">Min</div>
        {!only && (
          <div className="row" data-testid="compare-usual">
            <span className="name">
              Usual <TipQ text={COMPARE_USUAL} />
            </span>
            <div className="strip usual-strip">
              {played.length < USUAL.minGames ? (
                <span className="muted">Fewer than {USUAL.minGames} games: too few to say what is usual.</span>
              ) : usual.length === 0 ? (
                <span className="muted">No usual times: his minutes change from game to game.</span>
              ) : (
                <StintBars {...track} periods={REG_PERIODS} stints={usualShown} say={usualWords} active={pop?.key === 'usual' ? pop.stint : null} onHover={(s, _, el) => setPop(s && el ? { el, key: 'usual', stint: s, lines: [usualWords(s), `${formatMin(s[1] - s[0])} long`], opens: false } : null)} />
              )}
            </div>
            <div className="num" title="Minutes a game he played">{min === null ? '—' : formatMin(min)}</div>
          </div>
        )}
        {rows.map((r) => {
          const g = c.sel.games.find((x) => x.id === r.gameId) ?? data.games.find((x) => x.id === r.gameId)!;
          const raw = g.stintPts ? (r.ptsS ?? r.stints.map(() => 0)) : null;
          const cut = show ? partStints(r.stints, raw, show) : { stints: r.stints, pts: raw };
          const to: Route = { view: 'game', game: r.gameId, team, season, filters: c.sel.filters };
          return (
            <div key={r.gameId} className="row clickable" data-testid="compare-row" data-game={r.gameId} data-click={HINTS ? OPEN_CHART : undefined} onClick={() => nav(to)}>
              <span className="name">
                <a className="link" href={format(to)} onClick={(e) => e.stopPropagation()}>
                  {shortDate(r.date)} {r.home ? 'vs' : '@'}
                </a>{' '}
                <TeamLink team={r.opponent}>{r.opponent}</TeamLink>
              </span>
              <div className="strip">
                <StintBars
                  {...track}
                  periods={part ? REG_PERIODS : g.periods}
                  stints={cut.stints}
                  pts={cut.pts}
                  barPoints={barPoints}
                  opens
                  {...(part ? { closing: satTheRest(g, team, r.stints) } : {})}
                  active={pop?.key === r.gameId ? pop.stint : null}
                  onHover={(s, pts, el) => setPop(s && el ? { el, key: r.gameId, stint: s, lines: stintLines(s, pts, stintLineOf(g, g.players.find((x) => x.id === player && x.team === team), s), off), opens: true } : null)}
                />
              </div>
              <div className="num" data-testid="compare-min">{formatMin(part ? secondsIn(r.stints, part.from, part.to) : r.min)}</div>
            </div>
          );
        })}
      </div>
      {!only && !usualOnly && played.length > FIRST_ROWS && (
        <button type="button" className="link cmp-all" onClick={() => setAll(!all)} data-click={HINTS ? (all ? 'show fewer games' : 'show all these games') : undefined} data-testid="compare-all">
          {all ? `Show only the newest ${FIRST_ROWS}` : `Show all ${played.length} games he played`}
        </button>
      )}
    </>
  );
}

/** "Dec 25 @ CHA": opens the list of his games. */
function GamePick({ games, picked, onPick }: { games: PlayerSelection['rows']; picked: PlayerSelection['rows'][number]; onPick: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  useTapOutside(open, () => [box], () => setOpen(false));
  const words = (r: PlayerSelection['rows'][number]) => `${shortDate(r.date)} ${r.home ? 'vs' : '@'} ${r.opponent}`;
  return (
    <div className="cmp-pick" ref={setBox} onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
      <button type="button" className="rk-chip on" aria-expanded={open} onClick={() => setOpen(!open)} data-click={HINTS ? `${open ? 'close' : 'open'} the list of his games` : undefined} data-testid="compare-game">
        {words(picked)} <span aria-hidden>▾</span>
      </button>
      {open && (
        <div className="cmp-games rk-chips" role="group" aria-label="His games, newest first" data-testid="compare-games">
          {games.map((r) => (
            <button
              key={r.gameId}
              type="button"
              className={`rk-chip${r === picked ? ' on' : ''}`}
              aria-pressed={r === picked}
              data-game={r.gameId}
              onClick={() => {
                setOpen(false);
                if (r !== picked) onPick(r.gameId);
              }}
            >
              {words(r)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Type a name, pick the player for the second half (this season's players only). */
function PlayerPick({ season, not, again, onPick }: { season: string; not: number; again: boolean; onPick: (h: SearchHit) => void }) {
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const index = useAsync(() => loadPlayers(season), [season]);
  const hits = useMemo(() => (q.trim() && index.status === 'ok' ? searchPlayers({ [season]: index.value.filter((x) => x[0] !== not) }, q, season) : []), [q, index, season, not]);
  const pick = (h: SearchHit | undefined) => {
    if (!h) return;
    setQ('');
    onPick(h);
  };
  return (
    <div className="cmp-search">
      <input
        type="search"
        className="home-search-input"
        placeholder={again ? 'Type another name to change him' : 'Type a name, like Jalen Johnson'}
        aria-label="The player to compare with"
        role="combobox"
        aria-expanded={!!q.trim()}
        aria-controls="compare-search-list"
        aria-activedescendant={hits.length ? `compare-search-${active}` : undefined}
        autoComplete="off"
        spellCheck={false}
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setActive(0);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setQ('');
          else if (e.key === 'Enter') pick(hits[active]);
          else if (hits.length && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
            e.preventDefault();
            setActive((active + (e.key === 'ArrowDown' ? 1 : hits.length - 1)) % hits.length);
          }
        }}
        data-testid="compare-search"
      />
      {q.trim() && (
        <div className="home-search-drop psearch">
          <ul className="psearch-list" id="compare-search-list" role="listbox">
            {hits.map((h, i) => (
              <li key={h.id} id={`compare-search-${i}`} role="option" aria-selected={i === active}>
                <button type="button" className={`psearch-item${i === active ? ' active' : ''}`} onMouseEnter={() => setActive(i)} onClick={() => pick(h)} data-click={HINTS ? `compare with ${h.name}` : undefined} data-testid="compare-result" data-player={h.id}>
                  <Headshot id={h.id} name={h.name} />
                  <span className="psearch-name">{h.name}</span>
                  <span className="psearch-team">{h.teams.at(-1)}</span>
                </button>
              </li>
            ))}
            {!hits.length && <li className="psearch-empty muted">{index.status === 'loading' ? 'Loading players…' : index.status === 'error' ? 'Could not load the players.' : `Nobody is called “${q.trim()}” this season.`}</li>}
          </ul>
        </div>
      )}
    </div>
  );
}
