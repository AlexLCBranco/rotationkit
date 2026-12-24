import { useCallback, useEffect, useMemo, useState } from 'react';
import { NAME_COL_MIN, nameColWidth } from '../app/nameWidth.ts';
import { appearanceIndex, loadSchedule, loadTeamGames } from '../app/data.ts';
import { restForTeam } from '../domain/rest.ts';
import { useAsync, useElementWidth } from '../app/hooks.ts';
import { andList, basedOn, describeSelection, formatMin, shortDate, USG_TITLE } from '../app/labels.ts';
import { formatUsg } from '../domain/usage.ts';
import { shortNames } from '../app/names.ts';
import { format, type Route } from '../app/route.ts';
import { teamName } from '../app/teams.ts';
import { isRarelyUsed, sitCells, quarterAverages, selectGames, sitPattern, teamPattern, type Filters as F, type PlayerPattern, type QuarterAverages, type Selection } from '../domain/patterns.ts';
import { formatClock, periodAt, periodEnd } from '../domain/time.ts';
import type { Game } from '../domain/types.ts';
import { Filters, wwNames } from './Filters.tsx';
import { BoxScoreButton } from './GameLinks.tsx';
import { HeatDefs, HeatStrip } from './HeatStrip.tsx';
import { Headshot, TeamLogo } from './Headshot.tsx';
import { PatternChart, RareToggle, TypicalLegend } from './PatternChart.tsx';
import { LegendLine, LegendQ } from './Legend.tsx';
import { PageRows, Row, SeasonChips, SetChips } from './PageRows.tsx';
import { TeamPicker } from './TeamPicker.tsx';
import { SET_WORDS } from '../domain/gameSet.ts';
import { withSet } from '../domain/patterns.ts';
import { PlayerLink, TeamLink } from './Links.tsx';
import { PlayerName } from './PlayerName.tsx';
import { GameByGame, GameByGameLegend } from './GameByGame.tsx';
import { closersTable, type CloserRow } from '../domain/closers.ts';
import { CLOSE_GAME } from '../domain/config.ts';
import type { Game as G } from '../domain/types.ts';
import { SitKey, SitTds } from './SitCells.tsx';
import { HelpLink } from './HelpLink.tsx';
import { GameSquares, MissedBadge, SquaresLegend } from './GameSquares.tsx';
import { gameMarks, missedTag, type GameMark, type MissedTag } from '../domain/missedGames.ts';
import { seasonOf } from '../domain/season.ts';
import { inSet } from '../domain/gameSet.ts';
import { chartLayout, squaresWidth } from '../domain/chartLayout.ts';
import { usePhone, useWide } from '../app/phone.ts';
import { sideColumnWidth } from '../domain/sideColumn.ts';
import { missingGames } from '../app/notLoaded.ts';
import { missingFrom, notInNumbers } from '../domain/notLoaded.ts';
import { LastFiveGames, LastGameCard, NextGameBox } from './SideColumn.tsx';

type PlayerAvail = { marks: GameMark[]; tag: MissedTag | null };

interface Props {
  seasons: string[];
  season: string;
  team: string;
  route: Extract<Route, { view: 'team' }>;
  nav: (r: Route) => void;
}

/** "Q2 6:00–5:30" for a bucket. */
export function bucketLabel(b: number, size: number): string {
  const s = b * size;
  const p = periodAt(s + 0.05);
  const end = periodEnd(p);
  return `Q${p} ${formatClock(end - s)}–${formatClock(end - s - size)}`;
}

/** Team-mates in a season (box-score listings + inactive lists), for names and the with/without picker. */
export function rosterOf(games: Game[], team: string) {
  const people = [...games.flatMap((g) => g.players.filter((p) => p.team === team)), ...games.flatMap((g) => (g.inactive ?? []).filter((p) => p.team === team))];
  const names = shortNames(people);
  const minutes = new Map<number, number>();
  for (const g of games) for (const p of g.players) if (p.team === team && p.played) minutes.set(p.id, (minutes.get(p.id) ?? 0) + p.min);
  const teammates = [...minutes.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => ({ id, label: names.get(id) ?? String(id) }));
  return { names, teammates };
}

/** RK-47: " · 1 played game not in these numbers yet", after a line of averages. */
export function NotInNumbers({ n }: { n: number }) {
  if (!n) return null;
  return (
    <>
      {' '}
      <span className="not-loaded" data-testid="not-in-numbers">
        · {notInNumbers(n)}
      </span>
    </>
  );
}

export function SelectionSummary({
  sel,
  missing = 0,
  names,
  seasons,
  onSwitchSeason,
  onClearWW,
}: {
  sel: Selection;
  /** RK-47: played games of this selection with no data yet. */
  missing?: number;
  names: Map<number, string>;
  seasons: string[];
  onSwitchSeason: (s: string) => void;
  /** RK-33: the "Show all games" button when no game matches the with/without pick. */
  onClearWW?: () => void;
}) {
  const n = sel.games.length;
  const older = seasons[seasons.indexOf(sel.season) - 1];
  const ww = sel.withWithout;
  const mode = sel.filters.withWithout?.mode;
  const flagged = sel.games.filter((g) => g.quality).length;
  const games = (k: number) => `${k} game${k === 1 ? '' : 's'}`;
  const who = (ww?.players ?? []).map((id, i) => (
    <span key={id}>
      {i > 0 && ', '}
      <PlayerLink id={id} team={sel.team} season={sel.season}>
        {names.get(id) ?? ww!.names[i]}
      </PlayerLink>
    </span>
  ));
  const plainWho = andList((ww?.players ?? []).map((id, i) => names.get(id) ?? ww!.names[i]!));
  const several = (ww?.players.length ?? 0) > 1;
  return (
    <div className="summary">
      <p className="label" data-testid="selection-label">
        <strong>{describeSelection(sel, names)}</strong> <span className="based">· {basedOn(n, sel.filters.set)}</span>
        <NotInNumbers n={missing} />
      </p>
      {mode && !ww && (
        <p className="groups" data-testid="ww-groups">
          Now pick one or more players for {mode === 'with' ? '“With…”' : '“Without…”'}.
        </p>
      )}
      {ww && (
        <p className="groups" data-testid="ww-groups">
          {several ? (
            <>
              {mode === 'with' ? 'With' : 'Without'} {who} · {games(mode === 'with' ? ww.withGames : ww.withoutGames)}
            </>
          ) : (
            <>
              With {who}: {games(ww.withGames)} · Without: {games(ww.withoutGames)}
            </>
          )}
          {ww.withoutEstimated && <span className="est"> (estimated — some games have no official inactive list)</span>}
          {ww.notWithTeam > 0 && (
            <span className="muted">
              {' '}
              · {games(ww.notWithTeam)} {several ? 'when one of them was not with the team' : 'before/after his time with the team'} not counted
            </span>
          )}
        </p>
      )}
      {ww && sel.candidates === 0 && (
        <p className="note" data-testid="ww-none">
          {mode === 'with'
            ? `No game where ${plainWho} ${several ? 'all played' : 'played'}.`
            : `No game where ${plainWho} ${several ? (ww.players.length === 2 ? 'were both out' : 'were all out') : 'was out'}.`}{' '}
          {onClearWW && (
            <button className="link" onClick={onClearWW} data-testid="ww-clear">
              Show all games
            </button>
          )}
        </p>
      )}
      {n < 5 && older && (
        <p className="note" data-testid="low-sample">
          {n === 0 ? 'No games' : `Only ${n} game${n === 1 ? '' : 's'}`} {n === 1 ? 'matches' : 'match'} in {sel.season}.{' '}
          <button className="link" onClick={() => onSwitchSeason(older)}>
            Show the same view for {older}
          </button>
        </p>
      )}
      {flagged > 0 && (
        <p className="warn" data-testid="flag-summary">
          ⚠ {flagged} game{flagged === 1 ? '' : 's'} in this selection {flagged === 1 ? 'has' : 'have'} a data note (shown in the player and game views).
        </p>
      )}
    </div>
  );
}

export function TeamView({ seasons, season, team, route, nav }: Props) {
  const ww = route.filters.withWithout;
  const vs = route.vs && route.vs !== team ? route.vs : null;
  // Team A's games also feed the with/without picker (memoized loads are shared with the block below).
  const roster = useAsync(async () => rosterOf(await loadTeamGames(season, team), team), [season, team]);
  const go = (patch: { team?: string; season?: string; filters?: F; vs?: string | null }) =>
    nav({
      view: 'team',
      team: patch.team ?? team,
      season: patch.season ?? season,
      filters: patch.filters ?? route.filters,
      vs: patch.vs === undefined ? vs : patch.vs,
    });
  // RK-28: one name column width for the whole page (both teams in a matchup), fitting the longest name.
  const [nameWs, setNameWs] = useState<Record<string, number>>({});
  const onNameW = useCallback((t: string, w: number) => setNameWs((m) => (m[t] === w ? m : { ...m, [t]: w })), []);
  const nameW = Math.max(NAME_COL_MIN, ...[team, vs].map((t) => (t && nameWs[t]) || 0));
  return (
    <div className="page team-page" style={{ '--name-w': `${nameW}px` } as React.CSSProperties}>
      <HeatDefs />
      <PageRows
        line={
          <>
            <Row label="Season">
              <SeasonChips seasons={seasons} season={season} onChange={(s) => go({ season: s })} />
              <SetChips season={season} value={route.filters.set ?? 'regular'} onChange={(s) => go({ filters: withSet(route.filters, s) })} />
            </Row>
            <Row label="Team" testId="team-row">
              <TeamPicker team={team} onChange={(t) => go({ team: t, vs: vs === t ? null : vs })} />
              <span className="tpk-vs">vs</span>
              <TeamPicker team={vs} onChange={(t) => go({ vs: t || null })} label="Versus" testId="vs-picker" none={['No matchup', 'Just this team']} skip={team} />
            </Row>
          </>
        }
      />
      <Filters filters={route.filters} {...(roster.status === 'ok' ? { teammates: roster.value.teammates } : {})} onFilters={(f) => go({ filters: f })} />
      <TeamBlock seasons={seasons} season={season} team={team} filters={route.filters} nav={nav} go={go} nameW={nameW} onNameW={onNameW} side />
      {vs && (
        <TeamBlock
          seasons={seasons}
          season={season}
          team={vs}
          filters={withoutWW(route.filters)}
          wwNote={ww?.players.length ? `With/without ${roster.status === 'ok' ? wwNames(ww.players, roster.value.teammates) : ''} applies to ${team} only.` : null}
          nav={nav}
          go={go}
          nameW={nameW}
          onNameW={onNameW}
        />
      )}
    </div>
  );
}

/** RK-42: the block's content, with the right column beside it when `width` is set (else the content alone, as before). */
function SideWrap({ width, events, side, children }: { width: number | null; events: React.HTMLAttributes<HTMLDivElement>; side: React.ReactNode; children: React.ReactNode }) {
  if (width === null) return <>{children}</>;
  return (
    <div className="side-wrap" style={{ '--side-w': `${width}px` } as React.CSSProperties}>
      <div className="side-main" {...events}>
        {children}
      </div>
      <aside className="side-col" data-testid="side-column">
        {side}
      </aside>
    </div>
  );
}

export const withoutWW = (f: F): F => {
  const { withWithout: _, ...rest } = f;
  return rest;
};

type Computed = ReturnType<typeof rosterOf> & { sel: Selection; tp: ReturnType<typeof teamPattern>; qa: QuarterAverages[] };
const computedCache = new WeakMap<object, Map<string, Computed>>();

function TeamBlock({
  seasons,
  season,
  team,
  filters,
  nav,
  go,
  wwNote,
  nameW,
  onNameW,
  side = false,
}: {
  /** RK-42: this block may draw the right column (the page's own team; not the matchup's second team). */
  side?: boolean;
  seasons: string[];
  season: string;
  team: string;
  filters: F;
  nav: (r: Route) => void;
  go: (patch: { season?: string; filters?: F }) => void;
  wwNote?: string | null;
  nameW: number;
  onNameW: (team: string, w: number) => void;
}) {
  const data = useAsync(async () => {
    const [games, schedule] = await Promise.all([loadTeamGames(season, team), loadSchedule(season).catch(() => [])]);
    // RK-21: every view shows which games each player missed, so the appearance index is always loaded.
    const idx = await appearanceIndex(season, games);
    const played = new Set(games.map((g) => g.id));
    return { games, idx, rest: restForTeam(schedule, team), schedule, played, missing: missingGames(schedule, played, team) };
  }, [season, team]);
  const [hover, setHover] = useState<{ player: number; bucket: number; x: number; y: number } | null>(null);
  const [view, setView] = useState<'typical' | 'heat' | 'games'>('typical');
  const [showRare, setShowRare] = useState(false);
  const phone = usePhone();

  const computed = useMemo(() => {
    if (data.status !== 'ok') return null;
    const { games, idx, rest } = data.value;
    // Each selection is computed once per loaded data (RK-8: going back to one is instant).
    const cache = computedCache.get(data.value) ?? computedCache.set(data.value, new Map()).get(data.value)!;
    const key = JSON.stringify([season, team, filters]);
    let c = cache.get(key);
    if (!c) {
      const sel = selectGames(games, season, team, filters, idx, rest);
      cache.set(key, (c = { ...rosterOf(games, team), sel, tp: teamPattern(sel), qa: quarterAverages(sel) }));
    }
    return c;
  }, [data, season, team, filters]);

  // RK-28: the width this team's longest name needs (the page takes the widest of its teams).
  const ownNameW = useMemo(() => (computed ? nameColWidth(computed.tp.players.map((p) => p.name)) : 0), [computed]);
  useEffect(() => onNameW(team, ownNameW), [team, ownNameW, onNameW]);

  // RK-21: per player, one mark per game of the sample (newest first) and the "out last N" / "back N" tag.
  // The tag depends on the team's whole season only, so it survives filter changes; the marks follow the sample.
  const tags = useMemo(() => {
    if (data.status !== 'ok') return null;
    const { games, idx } = data.value;
    const teamGames = games
      .filter((g) => seasonOf(g.id) === season && (g.home.tri === team || g.away.tri === team) && inSet(g.id, filters.set ?? 'regular'))
      .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
    const memo = new Map<number, MissedTag | null>();
    return (id: number) => (memo.has(id) ? memo.get(id)! : memo.set(id, missedTag(teamGames, team, id, idx)).get(id)!);
  }, [data, season, team, filters.set]);
  const avail = useMemo(() => {
    if (!computed || !tags || data.status !== 'ok') return null;
    const { idx } = data.value;
    const newest = [...computed.sel.games].reverse();
    const memo = new Map<number, PlayerAvail>();
    return (id: number): PlayerAvail => {
      let v = memo.get(id);
      if (!v) memo.set(id, (v = { marks: gameMarks(newest, team, id, idx), tag: tags(id) }));
      return v;
    };
  }, [computed, tags, data, team]);
  const squares = (id: number, perLine: number) =>
    avail && <GameSquares marks={avail(id).marks} team={team} season={season} filters={filters} nav={nav} perLine={perLine} />;
  const badge = (id: number) => avail && <MissedBadge tag={avail(id).tag} />;
  // RK-37: Heat map columns on a computer: the strips keep the chart's width, the squares sit beside them after a gap.
  const [heatRef, heatW] = useElementWidth<HTMLDivElement>();
  const heatName = Math.max(230, nameW - 52);
  const heat = chartLayout(heatW, heatName + 56 + 2 * 10, computed?.tp.games ?? 0, phone, true);
  const heatStyle = (
    phone
      ? { '--gp-w': `${squaresWidth(computed?.tp.games ?? 0, true)}px` }
      : { '--tp-cols': `${heatName}px 56px ${heat.W}px ${heat.gpWidth}px`, '--gp-gap': `${heat.gap - 10}px` }
  ) as unknown as React.CSSProperties;

  // RK-42: the right column, when the block has room for it beside the chart and its squares (never on a phone).
  const [blockRef, blockW] = useElementWidth<HTMLElement>();
  const sideW = side && computed ? sideColumnWidth(blockW, Math.max(nameW, heatName + 56 + 2 * 10), computed.tp.games, phone) : null;
  // Pointed row and pinned row are kept apart: letting go (click again, Esc) shows the row under the pointer.
  const [pointed, setPointed] = useState<number | null>(null);
  const [pinned, setPinned] = useState<number | null>(null);
  useEffect(() => (setPointed(null), setPinned(null)), [team, season]);
  useEffect(() => {
    if (pinned === null) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setPinned(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pinned]);
  const rowOf = (e: React.SyntheticEvent) => {
    const row = (e.target as Element).closest?.('[data-testid="player-row"]');
    const id = Number(row?.getAttribute('data-player'));
    return row && Number.isFinite(id) && id > 0 ? id : null;
  };
  const sideEvents = sideW
    ? {
        onPointerOver: (e: React.PointerEvent) => {
          const id = rowOf(e);
          if (id !== null) setPointed(id);
        },
        onClick: (e: React.MouseEvent) => {
          const id = rowOf(e);
          if (id === null || (e.target as Element).closest('a')) return;
          setPointed(id);
          setPinned((p) => (p === id ? null : id));
        },
      }
    : {};
  const picked = pinned ?? pointed;
  const pickedName = picked !== null ? (computed?.tp.players.find((p) => p.id === picked)?.name ?? null) : null;

  const hp = hover && computed?.tp.players.find((p) => p.id === hover.player);
  // Team id (for the logo) from the team's own games.
  const g0 = data.status === 'ok' ? data.value.games[0] : undefined;
  const teamId = g0 ? (g0.home.tri === team ? g0.home.id : g0.away.id) : 0;

  const rareHeat = computed ? computed.tp.players.filter((p) => isRarelyUsed(p.gamesPlayed, computed.tp.games)) : [];
  const heatRow = (p: PlayerPattern, rare: boolean) => (
    <div className={`tp-row${rare ? ' rare' : ''}`} key={p.id} data-testid="player-row" data-player={p.id} data-rare={rare}>
      <span className="tp-player">
        <Headshot id={p.id} name={p.name} />
        <span className="gc-namebox">
          <PlayerLink
            id={p.id}
            team={team}
            season={season}
            className={`tp-name${phone && Math.max(...(computed!.names.get(p.id) ?? p.name).split(/[\s-]+/).map((w) => w.length)) > 10 ? ' long' : ''}`}
          >
            {/* RK-29: full name on a computer, last name on a phone (as every chart and table of the page) */}
            {phone ? (computed!.names.get(p.id) ?? p.name) : p.name}
          </PlayerLink>
          {badge(p.id)}
        </span>
      </span>
      <span className="tp-min">{formatMin(p.avgMin)}</span>
      <HeatStrip
        shares={p.onCourt}
        bucketSeconds={computed!.tp.bucketSeconds}
        active={hover?.player === p.id ? hover.bucket : null}
        onHover={(b, e) => {
          const r = (e.currentTarget as Element).closest('.tp-grid')!.getBoundingClientRect();
          setHover({ player: p.id, bucket: b, x: e.clientX - r.left, y: e.clientY - r.top });
        }}
      />
      <span className="tp-gp" data-testid="gp" data-played={p.gamesPlayed}>
        {squares(p.id, heat.perLine)}
      </span>
    </div>
  );

  // RK-24: the current view's legend (desktop: one line under the chart; phone: behind the "?" by the view switch)
  const legend = (onPhone: boolean) =>
    !computed ? null : view === 'typical' ? (
      <TypicalLegend sel={computed.sel} tp={computed.tp} phone={onPhone} />
    ) : view === 'games' ? (
      <GameByGameLegend sel={computed.sel} phone={onPhone} />
    ) : (
      <span className="legend-part heat-legend" data-testid="heat-legend" aria-label="Color scale">
        <span>On court:</span>
        <span className="chip">
          <i className="ramp" /> 0% → 100% of games
        </span>
        <span className="chip">
          <i className="excluded-swatch" />
          only garbage time (excluded)
        </span>
        <span className="muted">{onPhone ? 'Tap' : 'Hover or tap'} a strip for details.</span>
      </span>
    );
  const legends = (onPhone: boolean) =>
    computed && (
      <>
        {legend(onPhone)}
        <span className="legend-part">
          <SquaresLegend />
        </span>
      </>
    );
  return (
    <section className="team-block" data-testid="team-block" data-team={team} ref={blockRef}>
      <h2 className="block-head">
        <TeamLogo teamId={teamId} tri={team} />
        <TeamLink team={team} season={season}>
          {teamName(team)}
        </TeamLink>
      </h2>
      {data.status === 'loading' && <p className="muted">Loading {teamName(team)} {season}…</p>}
      {data.status === 'error' && <p className="error">Could not load games: {data.error}</p>}
      {computed && (
        <SideWrap
          width={sideW}
          events={sideEvents}
          side={
            data.status === 'ok' && (
              <>
                <NextGameBox missing={data.value.missing} games={data.value.games} schedule={data.value.schedule} played={data.value.played} team={team} season={season} filters={filters} nav={nav} />
                <LastGameCard missing={data.value.missing} games={data.value.games} team={team} season={season} filters={filters} nav={nav} />
                <LastFiveGames games={data.value.games} team={team} season={season} filters={filters} nav={nav} player={picked} name={pickedName} pinned={pinned !== null} />
              </>
            )
          }
        >
          <SelectionSummary sel={computed.sel} missing={data.status === 'ok' ? missingFrom(computed.sel, data.value.missing, data.value.rest).length : 0} names={computed.names} seasons={seasons} onSwitchSeason={(s) => go({ season: s })} onClearWW={() => go({ filters: withoutWW(filters) })} />
          {wwNote && <p className="muted">{wwNote}</p>}
          {computed.tp.players.length > 0 && (
            <div className="view-line">
            <div className="seg view-seg" role="group" aria-label="Pattern view">
              <button aria-pressed={view === 'typical'} onClick={() => setView('typical')}>
                Typical stints
              </button>
              <button aria-pressed={view === 'heat'} onClick={() => setView('heat')}>
                Heat map
              </button>
              <button aria-pressed={view === 'games'} onClick={() => setView('games')}>
                Game by game
              </button>
            </div>
            <LegendQ label="What the colors and squares mean" testId="view-legend">
              {legends(true)}
            </LegendQ>
            </div>
          )}
          {computed.tp.players.length === 0 ? (
            <p className="muted">No games match these filters.</p>
          ) : view === 'games' ? (
            <GameByGame
              sel={computed.sel}
              tp={computed.tp}
              names={computed.names}
              idx={data.status === 'ok' ? data.value.idx : new Map()}
              showRare={showRare}
              onToggleRare={() => setShowRare(!showRare)}
              nav={nav}
              squares={squares}
              badge={badge}
              nameW={nameW}
            />
          ) : view === 'typical' ? (
            <PatternChart
              sel={computed.sel}
              tp={computed.tp}
              names={computed.names}
              showRare={showRare}
              onToggleRare={() => setShowRare(!showRare)}
              squares={squares}
              badge={badge}
              nameW={nameW}
            />
          ) : (
            <>
              <div className="tp-grid" data-testid="team-grid" ref={heatRef} style={heatStyle} onPointerLeave={(e) => e.pointerType === 'mouse' && setHover(null)}>
                <div className="tp-row tp-head">
                  <span className="tp-player">Player</span>
                  <span className="tp-min">MIN</span>
                  <span className="tp-quarters">
                    {['Q1', 'Q2', 'Q3', 'Q4'].map((q) => (
                      <span key={q}>{q}</span>
                    ))}
                  </span>
                  <span className="tp-gp" title="One square per game of this selection, newest first">
                    Games
                  </span>
                </div>
                {computed.tp.players.filter((p) => !isRarelyUsed(p.gamesPlayed, computed.tp.games)).map((p) => heatRow(p, false))}
                {rareHeat.length > 0 && <RareToggle count={rareHeat.length} games={computed.tp.games} open={showRare} onToggle={() => setShowRare(!showRare)} />}
                {showRare && rareHeat.map((p) => heatRow(p, true))}
                {hp && hover && (
                  <div className="gc-tip" data-testid="pattern-tip" style={{ left: hover.x, top: hover.y, transform: `translate(${hover.x > 500 ? 'calc(-100% - 12px)' : '12px'}, -120%)` }}>
                    <strong>{computed.names.get(hp.id) ?? hp.name}</strong> · {bucketLabel(hover.bucket, computed.tp.bucketSeconds)} ·{' '}
                    {hp.eligibleAtMid[hover.bucket]! > 0
                      ? `on court in ${hp.onAtMid[hover.bucket]} of ${hp.eligibleAtMid[hover.bucket]} games${hp.onCourt[hover.bucket] != null ? ` (${Math.round(hp.onCourt[hover.bucket]! * 100)}% of the time)` : ''}`
                      : 'only garbage time here (excluded)'}
                    {computed.tp.blowoutAtMid[hover.bucket]! > 0 ? ` · ${computed.tp.blowoutAtMid[hover.bucket]} garbage-time game(s) excluded` : ''}
                  </div>
                )}
              </div>
            </>
          )}
          {computed.tp.players.length > 0 && <LegendLine testId="view-legend">{legends(false)}</LegendLine>}
          {computed.qa.length > 0 && <AveragesTable qa={computed.qa} sel={computed.sel} names={computed.names} />}
          {computed.sel.games.length > 0 && <ClosersTable games={computed.sel.games} sel={computed.sel} names={computed.names} />}
        </SideWrap>
      )}
    </section>
  );
}

function AveragesTable({ qa, sel, names }: { qa: QuarterAverages[]; sel: Selection; names: Map<number, string> }) {
  const ot = sel.games.some((g) => g.periods > 4);
  const qs = ot ? ['Q1', 'Q2', 'Q3', 'Q4', 'OT'] : ['Q1', 'Q2', 'Q3', 'Q4'];
  const f1 = (x: number) => x.toFixed(1);
  // Sortable columns: MIN (default), USG%, PF; always biggest first, ties by minutes.
  const [sort, setSort] = useState<'min' | 'usg' | 'pf'>('min');
  const rows = useMemo(() => [...qa].sort((a, b) => (sort === 'usg' ? (b.usg ?? -1) - (a.usg ?? -1) : sort === 'pf' ? b.pf - a.pf : 0) || b.min - a.min), [qa, sort]);
  const sit = useMemo(() => new Map(qa.map((p) => [p.id, sitCells(sitPattern(sel, p.id))])), [qa, sel]);
  const th = (key: typeof sort, label: string, title?: string) => (
    <th className={`num sortable${sort === key ? ' sorted' : ''}`} aria-sort={sort === key ? 'descending' : 'none'} title={title}>
      <button onClick={() => setSort(key)}>{label}</button>
      {key === 'usg' && <HelpLink section="usg" />}
    </th>
  );
  return (
    <details className="avg-table" open>
      <summary>
        Minutes & fouls per game <span className="muted">· {basedOn(sel.games.length, sel.filters.set)}{sel.filters.blowout ? ' · garbage-time minutes excluded (fouls always count)' : ''}</span>
      </summary>
      <div className="table-wrap">
        <table className="tbl" data-testid="averages-table">
          <thead>
            <tr>
              <th colSpan={4} />
              <th colSpan={qs.length} className="qgroup qgroup-start">MIN per quarter</th>
              <th colSpan={qs.length + 1} className="qgroup qgroup-start">PF per quarter</th>
              <th colSpan={4} className="qgroup qgroup-start" title="The usual game clock of his first change in each quarter. Hover or tap a box for the full sentence.">
                First change (usual clock)
              </th>
            </tr>
            <tr>
              <th className="name-col">Player</th>
              <th className="num">GP</th>
              {th('min', 'MIN')}
              {th('usg', 'USG%', USG_TITLE)}
              {qs.map((q, i) => (
                <th key={`m${q}`} className={`num${i === 0 ? ' qgroup-start' : ''}`}>
                  {q}
                </th>
              ))}
              {qs.map((q, i) => (
                <th key={`f${q}`} className={`num${i === 0 ? ' qgroup-start' : ''}`}>
                  {q}
                </th>
              ))}
              {th('pf', 'PF')}
              {['Q1', 'Q2', 'Q3', 'Q4'].map((q, i) => (
                <th key={`s${q}`} className={`sit-head${i === 0 ? ' qgroup-start' : ''}`}>
                  {q}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id} data-testid="avg-row" data-player={p.id}>
                <td className="name-cell">
                  <PlayerName id={p.id} name={p.name} short={names.get(p.id) ?? p.name} team={sel.team} season={sel.season} />
                </td>
                <td className="num">{p.gamesPlayed}</td>
                <td className="num strong">{formatMin(p.min)}</td>
                <td className="num" data-testid="avg-usg">
                  {formatUsg(p.usg)}
                </td>
                {qs.map((_, i) => (
                  <td key={`m${i}`} className={`num${i === 0 ? ' qgroup-start' : ''}`}>
                    {formatMin(p.minQ[i]!)}
                  </td>
                ))}
                {qs.map((_, i) => (
                  <td key={`f${i}`} className={`num${i === 0 ? ' qgroup-start' : ''}`}>
                    {f1(p.pfQ[i]!)}
                  </td>
                ))}
                <td className="num strong">{f1(p.pf)}</td>
                <SitTds cells={sit.get(p.id)!} />
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <SitKey cells={rows.flatMap((p) => sit.get(p.id) ?? [])} />
    </details>
  );
}

/** Close games of the selection (CLOSE_GAME): who plays them and who is on court at the final buzzer. */
function ClosersTable({ games, sel, names }: { games: G[]; sel: Selection; names: Map<number, string> }) {
  const { close, rows } = useMemo(() => closersTable(games, sel.team), [games, sel.team]);
  const wide = useWide();
  const pct = (r: CloserRow) => `${Math.round(r.share * 100)}%`;
  return (
    <details className="avg-table closers" open data-testid="closers">
      <summary>
        Closers{' '}
        <span className="muted" data-testid="closers-based-on">
          · {close.length ? `based on ${close.length} close game${close.length === 1 ? '' : 's'} · ${SET_WORDS[sel.filters.set ?? 'regular']}` : 'no close games in this selection'} (margin ≤ {CLOSE_GAME.margin} at some point in
          the last {CLOSE_GAME.lastSeconds / 60}:00 of Q4 or in overtime)
        </span>
      </summary>
      {rows.length > 0 && (
        <div className="closers-body">
        <div className="table-wrap">
          <table className="tbl" data-testid="closers-table">
            <thead>
              <tr>
                <th className="name-col">Player</th>
                <th className="num" title="Close games he played">
                  Close GP
                </th>
                <th className="num" title="On court at the final buzzer (as on the Q4 tab)">
                  Closed
                </th>
                <th className="num">Share</th>
                <th className="num" title="Average 4th-quarter + overtime minutes in the close games he played">
                  Q4+OT MIN
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} data-testid="closers-row" data-player={r.id}>
                  <td className="name-cell">
                    <PlayerName id={r.id} name={r.name} short={names.get(r.id) ?? r.name} team={sel.team} season={sel.season} />
                  </td>
                  <td className="num">{r.played}</td>
                  <td className="num strong">{r.closed}</td>
                  <td className="num">{pct(r)}</td>
                  <td className="num">{formatMin(r.q4Min)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {wide && <CloseGames close={close} sel={sel} />}
        </div>
      )}
    </details>
  );
}

/** RK-32 (1280 px and wider): beside Closers, the close games it counts, newest first; each opens that game's 4th quarter. */
function CloseGames({ close, sel }: { close: G[]; sel: Selection }) {
  const list = [...close].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  return (
    <section className="closers-games" data-testid="closers-games" aria-label="The close games">
      <h3>
        The {list.length} close game{list.length === 1 ? '' : 's'} <span className="muted">· newest first · click one for its 4th quarter</span>
      </h3>
      <table className="tbl">
        <thead>
          <tr>
            <th>Date</th>
            <th>Opponent</th>
            <th className="num">Score</th>
            <th>Result</th>
          </tr>
        </thead>
        <tbody>
          {list.map((g) => {
            const home = g.home.tri === sel.team;
            const [us, them] = home ? [g.home, g.away] : [g.away, g.home];
            const won = us.score > them.score;
            const href = format({ view: 'game', game: g.id, team: sel.team, season: sel.season, filters: sel.filters, tab: 'q4' });
            return (
              <tr key={g.id} data-testid="closers-game" data-game={g.id}>
                <td>
                  <a className="link" href={href} data-testid="closers-game-link">
                    {shortDate(g.date)}
                  </a>
                </td>
                <td>
                  {home ? 'vs' : '@'} <TeamLink team={them.tri}>{them.tri}</TeamLink>{' '}
                  <BoxScoreButton inList date={g.date} away={g.away.tri} home={g.home.tri} />
                </td>
                <td className="num">
                  <a className="link" href={href}>
                    {us.score}–{them.score}
                  </a>
                </td>
                <td className={won ? 'win' : 'loss'} title={won ? 'Win' : 'Loss'}>
                  {won ? 'W' : 'L'}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
