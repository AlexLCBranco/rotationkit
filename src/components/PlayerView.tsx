import { useEffect, useMemo, useState } from 'react';
import { appearanceIndex, loadSchedule, loadSeasonAppearances, loadTeamGames } from '../app/data.ts';
import { playerHref } from '../app/links.ts';
import { rememberPlayer } from '../app/recent.ts';
import { teamsOf } from '../domain/players.ts';
import { TeamLink, useLinkContext } from './Links.tsx';
import { restForTeam } from '../domain/rest.ts';
import { scheduleTags, type ScheduleTags } from '../domain/scheduleTags.ts';
import { ScheduleChips } from './ScheduleChips.tsx';
import { useAsync, useElementWidth } from '../app/hooks.ts';
import { usePhone } from '../app/phone.ts';
import { playerSideWidth } from '../domain/sideColumn.ts';
import { newestFirst } from '../app/listOrder.ts';
import { NextGameBox, PlayerGameTable } from './SideColumn.tsx';
import { formatMin, shortDate, USG_TITLE } from '../app/labels.ts';
import { formatUsg, usagePart, usageRate } from '../domain/usage.ts';
import { DEFAULT_Q4REST, format, type Route } from '../app/route.ts';
import { teamName } from '../app/teams.ts';
import { playerGames, selectGames, type Filters as F } from '../domain/patterns.ts';
import { periodEnd } from '../domain/time.ts';
import type { Stint } from '../domain/types.ts';
import { AxisLabels } from './Axis.tsx';
import { Filters } from './Filters.tsx';
import { PageRows, Row, SeasonChips, SetChips } from './PageRows.tsx';
import { withSet } from '../domain/patterns.ts';
import { describeStint, StintBars } from './Stints.tsx';
import { NotInNumbers, rosterOf, SelectionSummary, withoutWW } from './TeamView.tsx';
import { BroadcastTags, GameBadge } from './GameBadge.tsx';
import { quarterStats } from '../domain/gameChart.ts';
import { minutesTrend, sitCells, sitPattern, type Selection } from '../domain/patterns.ts';
import { gameMarks, missedTag, type GameMark } from '../domain/missedGames.ts';
import { GameSquares, MissedBadge, SquaresLegend } from './GameSquares.tsx';
import { seasonOf } from '../domain/season.ts';
import { inSet } from '../domain/gameSet.ts';
import type { Game, ScheduleEntry } from '../domain/types.ts';
import { MinutesTrend } from './MinutesTrend.tsx';
import { oneDecimal, playerAverages, playerLogRows, STAT_TITLES } from '../domain/playerLine.ts';
import { dnpLabel, type DnpLabel } from '../app/dnp.ts';
import { Headshot, TeamLogo } from './Headshot.tsx';
import { TEAM_BY_TRI } from '../data/teams.ts';
import { SettingsMenu } from './ReadoutMenu.tsx';
import { loadReadout, saveReadout } from '../app/readoutSettings.ts';
import { playerFullQ4 } from '../domain/fullQ4.ts';
import { playerRR } from '../domain/restReturn.ts';
import { RosterPanel } from './RosterPanel.tsx';
import { HelpLink } from './HelpLink.tsx';
import { CopyButton } from './CopyButton.tsx';
import { playerCopyTitle } from '../domain/copyTitle.ts';
import { SitBoxes, SitKey } from './SitCells.tsx';
import { BoxScoreButton } from './GameLinks.tsx';
import { IS_PRIVATE } from '../app/site.ts';
import { missingGames } from '../app/notLoaded.ts';
import { missingFrom, NOT_LOADED } from '../domain/notLoaded.ts';
import { withTeamByRule } from '../domain/availability.ts';

interface Props {
  seasons: string[];
  season: string;
  route: Extract<Route, { view: 'player' }>;
  nav: (r: Route) => void;
}

export function PlayerView({ seasons, season, route, nav }: Props) {
  const { team, player } = route;
  const data = useAsync(async () => {
    const [games, schedule] = await Promise.all([loadTeamGames(season, team), loadSchedule(season).catch(() => [])]);
    // RK-21: missed games are shown (squares, thin rows), so the appearance index is always loaded.
    const played = new Set(games.map((g) => g.id));
    // RK-47: only while he is with the team (a player traded away has no missing games here).
    const noData = missingGames(schedule, played, team);
    const apps = noData.length ? (await loadSeasonAppearances(season)).get(player) : undefined;
    const his = noData.filter((e) => withTeamByRule(apps, e, team));
    return { games, missing: noData, his, idx: await appearanceIndex(season, games), rest: restForTeam(schedule, team), tags: scheduleTags(schedule, team), sched: new Map(schedule.map((e) => [e.id, e])), schedule, played };
  }, [season, team, player]);
  // His teams this season (season-wide appearances, as the with/without rule uses): a traded player gets a switch.
  const teams = useAsync(async () => teamsOf(await loadSeasonAppearances(season), player), [season, player]);
  const links = useLinkContext();
  const phone = usePhone();
  const [pageRef, pageW] = useElementWidth<HTMLDivElement>();
  const sideW = playerSideWidth(pageW, phone);
  const [hover, setHover] = useState<{ game: string; stint: Stint; pts: number | null } | null>(null);
  const [readout, setReadout] = useState(loadReadout);
  const go = (patch: { season?: string; filters?: F }) => nav({ ...route, season: patch.season ?? season, filters: patch.filters ?? route.filters });

  const c = useMemo(() => {
    if (data.status !== 'ok') return null;
    const { games, idx, rest } = data.value;
    const roster = rosterOf(games, team);
    const sel = selectGames(games, season, team, route.filters, idx, rest);
    const rows = playerGames(sel, player);
    const inBox = new Set(rows.map((r) => r.gameId));
    // Selected games he missed while with the team (inactive list), for context.
    const missed = sel.games.flatMap((g) => {
      if (inBox.has(g.id)) return [];
      const x = g.inactive?.find((i) => i.id === player && i.team === team);
      return x ? [{ g, label: dnpLabel(x.reason, x.reasonDetail, true) }] : [];
    });
    const periods = Math.max(4, ...sel.games.filter((g) => inBox.has(g.id)).map((g) => g.periods));
    const anyName =
      games.flatMap((g) => g.players).find((p) => p.id === player)?.name ?? games.flatMap((g) => g.inactive ?? []).find((p) => p.id === player)?.name;
    const trend = minutesTrend(sel, player, idx);
    const fullQ4 = playerFullQ4(sel.games, player, team);
    // RK-21: one mark per selected game (newest first) and the "out last N" / "back N" tag from the team's season.
    const marks = gameMarks([...sel.games].reverse(), team, player, idx);
    const teamGames = games
      .filter((g) => seasonOf(g.id) === season && (g.home.tri === team || g.away.tri === team) && inSet(g.id, route.filters.set ?? 'regular'))
      .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
    const tag = missedTag(teamGames, team, player, idx);
    // RK-34: the same count as the "4th quarter: rest and return" page (the team's games of the season, this set).
    const rr = playerRR(teamGames, player, team, route.filters.set ?? 'regular');
    // Games he was out (not in the box score) while with the team: a thin row in his list instead of a gap.
    const outRows = new Map(marks.filter((m) => m.status === 'out').map((m) => [m.game.id, m]));
    // RK-39: his averages over the selection's games he played (follows every filter).
    const avg = playerAverages(sel.games, player, team);
    const noData = missingFrom(sel, data.value.his, rest);
    return { ...roster, sel, rows, noData, missed, periods, trend, avg, fullQ4, rr, marks, tag, outRows, sit: sitCells(sitPattern(sel, player)), fullName: anyName ?? String(player) };
  }, [data, season, team, player, route.filters]);

  const total = c ? periodEnd(c.periods) : 2880;
  // His list, newest first: games he is in the box score for, plus thin "out" rows for the games he missed.
  type Row = NonNullable<typeof c>['rows'][number];
  type ListRow = Row | { out: GameMark } | { noData: ScheduleEntry };
  const listRows = (games: Game[], rows: Row[]): ListRow[] => {
    const byId = new Map(rows.map((r) => [r.gameId, r]));
    // RK-47: a played game with no data yet keeps its place by date
    return newestFirst<Game | ScheduleEntry>([...games, ...c!.noData]).flatMap((g): ListRow[] => {
      if (!('players' in g)) return [{ noData: g }];
      const r = byId.get(g.id);
      if (r) return [r];
      const out = c!.outRows.get(g.id);
      return out ? [{ out }] : [];
    });
  };
  const fullName = c?.fullName;
  useEffect(() => {
    if (fullName && fullName !== String(player)) rememberPlayer({ id: player, name: fullName, team, season });
  }, [fullName, player, team, season]);
  const opp = (tri: string, cls?: string) => (
    <TeamLink team={tri} className={cls}>
      {tri}
    </TeamLink>
  );
  // RK-30: the page starts with the player: photo, full name as the page's heading, team logo + name (its Averages),
  // and the switch between his teams this season. Above every filter, on a computer and on a phone.
  const head = (
    <header className="pl-head" data-testid="player-head">
      <Headshot id={player} name={c?.fullName ?? ''} />
      <div className="pl-head-text">
        <h1 className="pl-name" data-testid="player-title">
          {c?.fullName ?? '…'} {c && <MissedBadge tag={c.tag} />}
        </h1>
        <div className="pl-team-line">
          <TeamLink team={team} className="pl-team" title={`${teamName(team)} averages`}>
            <TeamLogo teamId={TEAM_BY_TRI.get(team)?.id ?? 0} tri={team} />
            <span data-testid="player-team-name">{teamName(team)}</span>
          </TeamLink>
          {teams.status === 'ok' && teams.value.length > 1 && links && (
            <span className="team-switch" data-testid="team-switch" aria-label="His teams this season">
              <span className="muted">Teams this season:</span>
              {teams.value.map((t) => (
                <a key={t} href={playerHref(links, { id: player, team: t, season })} aria-current={t === team ? 'page' : undefined} data-testid="team-switch-option" data-team={t}>
                  {t}
                </a>
              ))}
            </span>
          )}
        </div>
      </div>
    </header>
  );
  const seasonRow = (
    <PageRows
      line={
        <Row label="Season">
          <SeasonChips seasons={seasons} season={season} onChange={(s) => go({ season: s })} />
          <SetChips season={season} value={route.filters.set ?? 'regular'} onChange={(s) => go({ filters: withSet(route.filters, s) })} />
        </Row>
      }
    />
  );
  const nextBox = sideW !== null && data.status === 'ok' && (
    <NextGameBox wide={IS_PRIVATE} missing={data.value.missing} games={data.value.games} schedule={data.value.schedule} played={data.value.played} team={team} season={season} filters={route.filters} nav={nav} />
  );
  const body = (
    <>
      {/* RK-45 (private site): "Next game" lies beside the name; the page has no right column */}
      {IS_PRIVATE && nextBox ? (
        <div className="pl-top">
          <div>
            {head}
            {seasonRow}
          </div>
          {nextBox}
        </div>
      ) : (
        <>
          {head}
          {seasonRow}
        </>
      )}
      <div className="pl-layout">
      <RosterPanel season={season} team={team} player={player} />
      <div className="pl-main">
      <Filters filters={route.filters} {...(c ? { teammates: c.teammates } : {})} onFilters={(f) => go({ filters: f })} />
      {data.status === 'loading' && <p className="muted">Loading…</p>}
      {data.status === 'error' && <p className="error">Could not load games: {data.error}</p>}
      {c && (
        <>
          <SelectionSummary sel={c.sel} missing={c.noData.length} names={c.names} seasons={seasons} onSwitchSeason={(s) => go({ season: s })} onClearWW={() => go({ filters: withoutWW(route.filters) })} />
          <div className="sit-line" data-testid="sit-line">
            <strong>First change (usual clock):</strong>
            <SitBoxes cells={c.sit} />
            <SitKey cells={c.sit} />
          </div>
          <p className="fq-counter" data-testid="fq-counter">
            <strong>Full Q4s:</strong> {c.fullQ4.full.size} of {c.fullQ4.played} game{c.fullQ4.played === 1 ? '' : 's'}
            <span className="muted"> · on court for the whole regulation 4th quarter (12:00) · games of this selection he played</span>
            <HelpLink section="fullq4" />
          </p>
          {c.rr && (
            <p className="fq-counter" data-testid="rr-counter" data-hits={c.rr.hits} data-close={c.rr.close}>
              <strong>Rest and return in the 4th:</strong>{' '}
              {c.rr.hits ? (
                <a
                  className="link"
                  data-testid="rr-counter-link"
                  href={format({ view: 'q4rest', team, season, filters: route.filters, q4rest: { ...DEFAULT_Q4REST, only: team, all: !c.rr.main, pick: `${team}-${player}` } })}
                >
                  {c.rr.hits} of {c.rr.close} close game{c.rr.close === 1 ? '' : 's'}
                </a>
              ) : (
                <>
                  0 of {c.rr.close} close game{c.rr.close === 1 ? '' : 's'}
                </>
              )}
              <span className="muted"> · started the 4th, sat down in it, came back and finished it · this season</span>
            </p>
          )}
          {c.marks.length > 0 && (
            <div className="pl-squares" data-testid="player-squares">
              <span className="pl-squares-head">
                <strong>Games:</strong> played {c.marks.filter((m) => m.status === 'played').length} of {c.marks.filter((m) => m.status !== 'not-with-team').length}
              </span>
              <GameSquares marks={c.marks} team={team} season={season} filters={route.filters} nav={nav} />
              <SquaresLegend />
            </div>
          )}
          <div className="pl-readout-bar" data-testid="player-bar">
            <div className="readout" aria-live="polite" data-testid="readout">
              {hover ? describeStint(hover.stint, hover.pts) : <span className="muted">Hover or tap a stint for details. Click a game to open it.</span>}
            </div>
            <SettingsMenu
              barsOnly
              value={readout}
              onChange={(r) => {
                setReadout(r);
                saveReadout(r);
              }}
            />
            {/* RK-36: copy his chart (the game rows below) */}
            {c.rows.length + c.outRows.size > 0 && (
              <CopyButton
                className="copy-inline"
                label="Copy his chart as a picture"
                of={(b) => b.closest<HTMLElement>('.page')?.querySelector<HTMLElement>('[data-testid=player-grid]') ?? null}
                title={playerCopyTitle(c.fullName, teamName(team), season, c.sel.games.map((x) => x.date))}
                day={c.sel.games.map((x) => x.date).sort().at(-1)}
                testId="copy-player"
              />
            )}
          </div>
          {c.rows.length === 0 && c.outRows.size === 0 && c.noData.length === 0 ? (
            <p className="muted">He has no games in this selection.</p>
          ) : (
            <>
            {/* RK-45 (private site): the old "His games" table's last line, right above the bars */}
            {IS_PRIVATE && !phone && c.avg && (
              <p className="pl-avg-top" data-testid="player-avg-top">
                <strong>
                  Average · {c.avg.games} game{c.avg.games === 1 ? '' : 's'} played:
                </strong>{' '}
                {formatMin(c.avg.min)} min · {oneDecimal(c.avg.pts)} pts · {oneDecimal(c.avg.reb)} reb · {oneDecimal(c.avg.ast)} ast
                <NotInNumbers n={c.noData.length} />
              </p>
            )}
            <div className={`grid player-grid${IS_PRIVATE ? ' big-bars' : ''}`} data-testid="player-grid">
              <div className="gh name">Game{IS_PRIVATE && <> <HelpLink section="schedule" /></>}</div>
              <div className="gh strip">
                <AxisLabels periods={c.periods} />
              </div>
              <div className="gh num">MIN</div>
              {/* RK-39: his box-score line for each game */}
              {(['PTS', 'REB', 'AST'] as const).map((k) => (
                <div key={k} className="gh num pv-stat" title={STAT_TITLES[k]}>
                  {k}
                </div>
              ))}
              {listRows(c.sel.games, c.rows).map((r) => 'noData' in r ? (
                <NoDataRow key={r.noData.id} e={r.noData} tags={data.status === 'ok' ? data.value.tags.get(r.noData.id) : undefined} team={team} opp={opp} />
              ) : 'out' in r ? (
                <OutRow key={r.out.game.id} m={r.out} tags={data.status === 'ok' ? data.value.tags.get(r.out.game.id) : undefined} team={team} season={season} filters={route.filters} nav={nav} opp={opp} />
              ) : (
                <div
                  className="row clickable"
                  key={r.gameId}
                  data-testid="game-row"
                  onClick={() => nav({ view: 'game', game: r.gameId, team, season, filters: route.filters })}
                >
                  <span className="name pv-game">
                    <span className="pv-when">
                      <a className="link" href={format({ view: 'game', game: r.gameId, team, season, filters: route.filters })} onClick={(e) => e.stopPropagation()}>
                        {shortDate(r.date)} {r.home ? 'vs' : '@'}
                      </a>{' '}
                      {opp(r.opponent)}
                      {(() => {
                        // RK-41 (private site): the game's box score
                        const g = c.sel.games.find((x) => x.id === r.gameId);
                        return g ? <> <BoxScoreButton inList date={g.date} away={g.away.tri} home={g.home.tri} /></> : null;
                      })()}
                    </span>
                    <RowMarks tags={data.status === 'ok' ? data.value.tags.get(r.gameId) : undefined} />
                    {/* RK-28: every tag shown whole; the column widens on a computer, a phone puts them on a second line */}
                    <span className="pv-tags" data-testid="pv-tags">
                    {(() => {
                      const g = c.sel.games.find((x) => x.id === r.gameId);
                      return g ? <GameBadge g={g} compact /> : null;
                    })()}
                    <BroadcastTags tv={data.status === 'ok' ? data.value.sched.get(r.gameId)?.tv : undefined} cup={data.status === 'ok' ? data.value.sched.get(r.gameId)?.cup : undefined} id={r.gameId} label={data.status === 'ok' ? data.value.sched.get(r.gameId)?.label : undefined} />
                    {c.fullQ4.full.has(r.gameId) && (
                      <span className="fq-mark" title="Played the full 4th quarter (12:00)" data-testid="fq-mark">
                        Q4
                      </span>
                    )}
                    {r.flagged && (
                      <span className="flag" title="This game has a data note" data-testid="flag">
                        {' '}
                        ⚠
                      </span>
                    )}
                    </span>
                  </span>
                  <div className="strip">
                    {r.played ? (
                      <StintBars
                        stints={r.stints}
                        total={total}
                        periods={c.periods}
                        labels
                        big={IS_PRIVATE && !phone}
                        pts={c.sel.games.find((x) => x.id === r.gameId)?.stintPts ? (r.ptsS ?? r.stints.map(() => 0)) : null}
                        barPoints={readout.barPoints}
                        active={hover?.game === r.gameId ? hover.stint : null}
                        onHover={(s, pts) => setHover(s ? { game: r.gameId, stint: s, pts } : null)}
                      />
                    ) : (
                      <DnpTag label={dnpLabel(r.reason, r.reasonDetail)} />
                    )}
                  </div>
                  <div className="num">{r.played ? formatMin(r.min) : '—'}</div>
                  <div className="num pv-stat" data-testid="pv-pts">{r.played ? r.pts : '—'}</div>
                  <div className="num pv-stat" data-testid="pv-reb">{r.played ? r.reb : '—'}</div>
                  <div className="num pv-stat" data-testid="pv-ast">{r.played ? r.ast : '—'}</div>
                  {/* phone: the three numbers fold into one line under the row */}
                  {r.played && <div className="pv-statline muted" data-testid="pv-statline">{r.pts} pts · {r.reb} reb · {r.ast} ast</div>}
                </div>
              ))}
            </div>
            </>
          )}
          {c.avg && (
            <p className="pv-averages" data-testid="player-averages" data-games={c.avg.games}>
              <strong>Averages over {c.avg.games} game{c.avg.games === 1 ? '' : 's'} played:</strong> <span title="Minutes per game he played">{formatMin(c.avg.min)} min</span> ·{' '}
              <span title="Points per game" data-testid="avg-pts">{oneDecimal(c.avg.pts)} pts</span> · <span title="Rebounds per game (missed shots he caught)">{oneDecimal(c.avg.reb)} reb</span> ·{' '}
              <span title="Assists per game (passes that led straight to a basket)">{oneDecimal(c.avg.ast)} ast</span>
              <NotInNumbers n={c.noData.length} />
            </p>
          )}
          <MinutesTrend {...c.trend} />
          {c.rows.some((r) => r.played) && <GameLog sel={c.sel} player={player} team={team} opp={opp} onOpen={(id) => nav({ view: 'game', game: id, team, season, filters: route.filters })} />}
          {c.missed.length > 0 && (
            <details className="missed">
              <summary>
                Missed {c.missed.length} game{c.missed.length === 1 ? '' : 's'} in this selection <HelpLink section="dnp" />
              </summary>
              <ul>
                {c.missed.map(({ g, label }) => (
                  <li key={g.id} data-testid="missed-game">
                    {shortDate(g.date)} {g.home.tri === team ? 'vs' : '@'} {opp(g.home.tri === team ? g.away.tri : g.home.tri)} <DnpTag label={label} />
                  </li>
                ))}
              </ul>
            </details>
          )}
        </>
      )}
      </div>
      </div>
    </>
  );
  // RK-45: on the private site the content (the bars) takes the whole width.
  // Public site, RK-44 / RK-43: the right column on a wide screen (the page keeps its old width; the column uses the room after it):
  // "Next game", then his game table.
  return (
    <div className="page player-page" ref={pageRef}>
      {IS_PRIVATE ? (
        body
      ) : sideW !== null && data.status === 'ok' ? (
        <div className="side-wrap pl-side-wrap" style={{ '--side-w': `${sideW}px` } as React.CSSProperties}>
          <div className="pl-body">{body}</div>
          <aside className="side-col" data-testid="side-column">
            {nextBox}
            {c && c.marks.length > 0 && <PlayerGameTable rows={playerLogRows(c.marks, player, team)} avg={c.avg} team={team} season={season} filters={route.filters} />}
          </aside>
        </div>
      ) : (
        <div className="pl-body">{body}</div>
      )}
    </div>
  );
}

/** Game-by-game minutes and fouls (OT periods combined), with an average row on top. */
function GameLog({ sel, player, team, opp, onOpen }: { sel: Selection; player: number; team: string; opp: (tri: string) => React.ReactNode; onOpen: (id: string) => void }) {
  const rows = [...sel.games]
    .reverse()
    .flatMap((g) => {
      const p = g.players.find((x) => x.id === player && x.team === team && x.played && x.stints.length);
      if (!p) return [];
      const q = quarterStats(p, g.periods);
      const fold = (f: (r: (typeof q)[number]) => number) => [0, 1, 2, 3].map((i) => f(q[i]!)).concat([q.slice(4).reduce((x, r) => x + f(r), 0)]);
      return [{ g, p, min: p.stints.reduce((x, [s, e]) => x + e - s, 0), minQ: fold((r) => r.min), pfQ: fold((r) => r.pf), usage: usagePart(g, p) }];
    });
  const ot = rows.some((r) => r.g.periods > 4);
  const qi = ot ? [0, 1, 2, 3, 4] : [0, 1, 2, 3];
  const qn = ['Q1', 'Q2', 'Q3', 'Q4', 'OT'];
  const n = rows.length;
  const avg = (f: (r: (typeof rows)[number]) => number) => rows.reduce((x, r) => x + f(r), 0) / n;
  return (
    <div className="table-wrap game-log">
      <h2 className="log-head">Game log</h2>
      <table className="tbl" data-testid="game-log">
        <thead>
          <tr>
            <th>Date</th>
            <th>Opp</th>
            <th>H/A</th>
            <th>Game</th>
            <th>Starter</th>
            <th className="num">MIN</th>
            <th className="num" title={USG_TITLE}>
              USG% <HelpLink section="usg" />
            </th>
            {qi.map((i) => (
              <th key={`m${i}`} className={`num${i === 0 ? ' qgroup-start' : ''}`}>
                {qn[i]} MIN
              </th>
            ))}
            {qi.map((i) => (
              <th key={`f${i}`} className={`num${i === 0 ? ' qgroup-start' : ''}`}>
                {qn[i]} PF
              </th>
            ))}
            <th className="num">PF</th>
          </tr>
        </thead>
        <tbody>
          <tr className="avg" data-testid="game-log-avg">
            <td colSpan={4}>Average · {n} game{n === 1 ? '' : 's'}</td>
            <td className="num">{Math.round(avg((r) => (r.p.starter ? 1 : 0)) * n)}/{n}</td>
            <td className="num">{formatMin(avg((r) => r.min))}</td>
            <td className="num" data-testid="game-log-usg">
              {formatUsg(usageRate(rows.map((r) => r.usage)))}
            </td>
            {qi.map((i) => (
              <td key={`m${i}`} className={`num${i === 0 ? ' qgroup-start' : ''}`}>
                {formatMin(avg((r) => r.minQ[i]!))}
              </td>
            ))}
            {qi.map((i) => (
              <td key={`f${i}`} className={`num${i === 0 ? ' qgroup-start' : ''}`}>
                {avg((r) => r.pfQ[i]!).toFixed(1)}
              </td>
            ))}
            <td className="num">{avg((r) => r.p.pf).toFixed(1)}</td>
          </tr>
          {rows.map((r) => {
            const home = r.g.home.tri === team;
            return (
              <tr key={r.g.id} className="clickable" onClick={() => onOpen(r.g.id)} data-testid="game-log-row">
                <td>{shortDate(r.g.date)}</td>
                <td>{opp(home ? r.g.away.tri : r.g.home.tri)}</td>
                <td>{home ? 'H' : 'A'}</td>
                <td>
                  <GameBadge g={r.g} compact />
                </td>
                <td>{r.p.starter ? 'Yes' : 'No'}</td>
                <td className="num strong">{formatMin(r.min)}</td>
                <td className="num" data-testid="game-log-usg">
                  {formatUsg(usageRate([r.usage]))}
                </td>
                {qi.map((i) => (
                  <td key={`m${i}`} className={`num${i === 0 ? ' qgroup-start' : ''}`}>
                    {r.minQ[i]! > 0 ? formatMin(r.minQ[i]!) : '—'}
                  </td>
                ))}
                {qi.map((i) => (
                  <td key={`f${i}`} className={`num${i === 0 ? ' qgroup-start' : ''}`}>
                    {r.pfQ[i] || ''}
                  </td>
                ))}
                <td className="num strong">{r.p.pf}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** DNP / inactive reason tag (src/app/dnp.ts) with the source's detail. */
function DnpTag({ label }: { label: DnpLabel }) {
  return (
    <span className="dnp-inline" data-testid="dnp-label" data-kind={label.kind}>
      <span className={`dnp-tag ${label.kind}`}>{label.tag}</span>
      {label.detail && <span className="dnp-detail">{label.detail}</span>}
    </span>
  );
}

/**
 * RK-46 (private site): how busy the team was, as on the team's game list: B2B, the 3-in-4 stretch, long rest. Always
 * drawn, also empty, so it keeps its column. A tap on a chip (phone) or inside its pop-up reads it: it does not open the row's game.
 */
function RowMarks({ tags }: { tags: ScheduleTags | undefined }) {
  const phone = usePhone();
  if (!IS_PRIVATE) return null;
  return (
    <span
      className="pv-marks"
      data-testid="pv-marks"
      onClick={(e) => {
        const inPopUp = !e.currentTarget.contains(e.target as Node); // the pop-up is drawn at the end of the page
        if (inPopUp || (phone && e.target !== e.currentTarget)) e.stopPropagation();
      }}
    >
      <ScheduleChips tags={tags} rest="long" />
    </span>
  );
}

/** RK-47: a played game with no data yet: says so in place of the bars; there is nothing to open. */
function NoDataRow({ e, tags, team, opp }: { e: ScheduleEntry; tags: ScheduleTags | undefined; team: string; opp: (tri: string) => React.ReactNode }) {
  const home = e.home === team;
  return (
    <div className="row no-data-row" data-testid="missing-row" data-id={e.id}>
      <span className="name">
        <span className="pv-when">
          {shortDate(e.date)} {home ? 'vs' : '@'} {opp(home ? e.away : e.home)}
        </span>
        <RowMarks tags={tags} />
      </span>
      <div className="no-data-text not-loaded">{NOT_LOADED}</div>
    </div>
  );
}

/** RK-21: a game he missed while with the team (not in the box score): a thin row, never a gap in his list. */
function OutRow({ m, tags, team, season, filters, nav, opp }: { m: GameMark; tags: ScheduleTags | undefined; team: string; season: string; filters: F; nav: (r: Route) => void; opp: (tri: string) => React.ReactNode }) {
  const to: Route = { view: 'game', game: m.game.id, team, season, filters };
  return (
    <div className="row clickable out-row" data-testid="out-row" data-game={m.game.id} onClick={() => nav(to)}>
      <span className="name">
        <span className="pv-when">
          <a className="link" href={format(to)} onClick={(e) => e.stopPropagation()}>
            {shortDate(m.game.date)} {m.home ? 'vs' : '@'}
          </a>{' '}
          {opp(m.opp)} <BoxScoreButton inList date={m.game.date} away={m.game.away.tri} home={m.game.home.tri} />
        </span>
        <RowMarks tags={tags} />
      </span>
      <div className="strip out-strip">
        <span className="out-text">
          Did not play · out{m.estimated ? ' (estimated)' : ''}
        </span>
      </div>
      <div className="num">—</div>
      <div className="num pv-stat">—</div>
      <div className="num pv-stat">—</div>
      <div className="num pv-stat">—</div>
    </div>
  );
}
