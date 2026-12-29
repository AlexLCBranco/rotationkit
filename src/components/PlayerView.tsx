import { HINTS, OPEN_CHART } from '../app/hints.ts';
import { useEffect, useMemo, useState } from 'react';
import { loadSeasonAppearances } from '../app/data.ts';
import { rememberPlayer } from '../app/recent.ts';
import { teamsOf } from '../domain/players.ts';
import { TeamLink } from './Links.tsx';
import { useAsync, useDataVersion, useElementWidth } from '../app/hooks.ts';
import { LIVE, soonOrOn, useLive } from '../app/live.ts';
import { usePhone } from '../app/phone.ts';
import { playerSideWidth } from '../domain/sideColumn.ts';
import { NextGameBox, PlayerGameTable } from './SideColumn.tsx';
import { formatMin, shortDate, USG_TITLE } from '../app/labels.ts';
import { formatUsg, usagePart, usageRate } from '../domain/usage.ts';
import { DEFAULT_Q4REST, format, type Route } from '../app/route.ts';
import { teamName } from '../app/teams.ts';
import { type Filters as F } from '../domain/patterns.ts';
import { Filters } from './Filters.tsx';
import { PageRows, Row, SeasonChips, SetChips } from './PageRows.tsx';
import { withSet } from '../domain/patterns.ts';
import { NotInNumbers, SelectionSummary, withoutWW } from './SelectionSummary.tsx';
import { loadPlayerGames, PlayerGames, PlayerHead, playerSelection, DnpTag } from './PlayerGames.tsx';
import { GameBadge } from './GameBadge.tsx';
import { quarterStats } from '../domain/gameChart.ts';
import { type Selection } from '../domain/patterns.ts';
import { GameSquares, SquaresLegend } from './GameSquares.tsx';
import { MinutesTrend } from './MinutesTrend.tsx';
import { oneDecimal, playerLogRows } from '../domain/playerLine.ts';
import { SettingsMenu } from './ReadoutMenu.tsx';
import { loadReadout, saveReadout } from '../app/readoutSettings.ts';
import { RosterPanel } from './RosterPanel.tsx';
import { PlayerTools } from './Tools.tsx';
import { HelpLink } from './HelpLink.tsx';
import { CopyButton } from './CopyButton.tsx';
import { playerCopyTitle } from '../domain/copyTitle.ts';
import { SitLine } from './SitCells.tsx';
import { IS_PRIVATE } from '../app/site.ts';
import { PlayerColumns, SoonLines } from './PlayerSide.tsx';
import { PlayerBar } from './PlayerBar.tsx';
import { PlayerNotes } from './Notes.tsx';
import { AverageLine, FourthLine } from './PlayerBand.tsx';
import { usePatternNames } from '../app/patternNames.ts';
import { pickedName } from '../domain/quarterPatterns.ts';
import { PARTS } from '../domain/showPart.ts';
import { CompareButton, CompareView } from './Compare.tsx';

interface Props {
  seasons: string[];
  season: string;
  route: Extract<Route, { view: 'player' }>;
  nav: (r: Route) => void;
}

export function PlayerView({ seasons, season, route, nav }: Props) {
  const { team, player } = route;
  const version = useDataVersion();
  const data = useAsync(() => loadPlayerGames(season, team, player), [season, team, player, version]);
  // RK-68 (private site): his team's game being played (or about to start): asked once a minute while this page is in view.
  const entry = useMemo(() => (LIVE && data.status === 'ok' ? (data.value.schedule.find((e) => (e.home === team || e.away === team) && soonOrOn(e, data.value.played)) ?? null) : null), [data, team]);
  const live = useLive(entry, season);
  // His teams this season (season-wide appearances, as the with/without rule uses): a traded player gets a switch.
  const teams = useAsync(async () => teamsOf(await loadSeasonAppearances(season), player), [season, player]);
  const phone = usePhone();
  const [pageRef, pageW] = useElementWidth<HTMLDivElement>();
  const sideW = playerSideWidth(pageW, phone);
  const [readout, setReadout] = useState(loadReadout);
  const go = (patch: { season?: string; filters?: F }) => nav({ ...route, season: patch.season ?? season, filters: patch.filters ?? route.filters });

  const names = usePatternNames();
  const c = useMemo(() => (data.status === 'ok' ? playerSelection(data.value, season, team, player, route.filters, names) : null), [data, season, team, player, route.filters, names]);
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
  const head = <PlayerHead player={player} name={c?.fullName} tag={c?.tag ?? null} team={team} season={season} {...(teams.status === 'ok' ? { teams: teams.value } : {})} />;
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
  const nextBox = !IS_PRIVATE && sideW !== null && data.status === 'ok' && (
    <NextGameBox missing={data.value.missing} games={data.value.games} schedule={data.value.schedule} played={data.value.played} team={team} season={season} filters={route.filters} nav={nav} />
  );
  const settings = (
    <SettingsMenu
      barsOnly
      value={readout}
      onChange={(r) => {
        setReadout(r);
        saveReadout(r);
      }}
    />
  );
  const tools = c && (
    <>
      {IS_PRIVATE && <CompareButton route={{ ...route, season }} nav={nav} />}
      {settings}
      {/* RK-36: copy his chart (the game rows below) */}
      {c.rows.length + c.outRows.size > 0 && (
        <CopyButton
          className="copy-inline"
          label="Copy his chart as a picture"
          of={(b) => b.closest<HTMLElement>('.page')?.querySelector<HTMLElement>('[data-testid=player-grid]') ?? null}
          title={playerCopyTitle(c.fullName, teamName(team), season, c.sel.games.map((x) => x.date)) + (route.show ? ` · ${PARTS[route.show].words}` : '') + (route.pattern ? ` · ${pickedName(route.pattern, names)}` : '')}
          day={c.sel.games.map((x) => x.date).sort().at(-1)}
          testId="copy-player"
        />
      )}
    </>
  );
  const summary = c && (
    <SelectionSummary short={IS_PRIVATE} sel={c.sel} missing={c.noData.length} names={c.names} seasons={seasons} onSwitchSeason={(s) => go({ season: s })} onClearWW={() => go({ filters: withoutWW(route.filters) })} />
  );
  // RK-69 (private site): two halves on one clock scale in place of his list; "Close compare" brings the list back.
  const comparing = IS_PRIVATE && c && data.status === 'ok' && route.compare;
  const main = comparing ? (
    <CompareView c={c} data={data.value} season={season} route={route} compare={comparing} nav={nav} settings={settings} barPoints={readout.barPoints} off={readout.off} />
  ) : (
    <>
      {IS_PRIVATE ? (
        <PlayerBar filters={route.filters} show={route.show} {...(c ? { teammates: c.teammates } : {})} onChange={(s) => nav({ ...route, season, filters: s.filters, show: s.show })} tools={tools} />
      ) : (
        <Filters filters={route.filters} {...(c ? { teammates: c.teammates } : {})} onFilters={(f) => go({ filters: f })} />
      )}
      {data.status === 'loading' && <p className="muted">Loading…</p>}
      {data.status === 'error' && <p className="error">Could not load games: {data.error}</p>}
      {c && data.status === 'ok' && (
        <>
          {IS_PRIVATE ? (
            <>
              <AverageLine c={c} player={player} team={team} show={route.show} />
              <FourthLine c={c} player={player} team={team} season={season} filters={route.filters} />
            </>
          ) : (
          <>
          {summary}
          <SitLine cells={c.sit} />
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
          </>
          )}
          <PlayerGames
            c={c}
            player={player}
            data={data.value}
            team={team}
            season={season}
            filters={route.filters}
            nav={nav}
            barPoints={readout.barPoints}
            off={readout.off}
            show={route.show}
            pattern={route.pattern}
            live={entry && live.answer && live.answer.state !== 'soon' ? { entry, state: live, game: live.answer.game } : undefined}
            summary={summary}
            tools={IS_PRIVATE && !phone ? null : tools}
          />
          {!IS_PRIVATE && c.avg && (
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
    </>
  );
  // RK-52 (private site): the player, his next game and the roster in a left column that stays; the rest right of it.
  if (IS_PRIVATE)
    return (
      <div className="page player-page" ref={pageRef}>
        <PlayerColumns
          head={head}
          tools={c && data.status === 'ok' ? <PlayerTools name={c.fullName} team={team} season={season} data={data.value} /> : <div className="tools" />}
          seasons={seasonRow}
          lines={<>{c && data.status === 'ok' && <SoonLines data={data.value} names={c.names} team={team} season={season} player={player} filters={route.filters} onFilters={(f) => go({ filters: f })} />}{(c || data.status !== 'loading') && <PlayerNotes key={player} player={player} />}</>}
          roster={<RosterPanel season={season} team={team} player={player} underPlayer />}
        >
          {main}
        </PlayerColumns>
      </div>
    );
  const body = (
    <>
      {head}
      {seasonRow}
      <div className="pl-layout">
        <RosterPanel season={season} team={team} player={player} />
        <div className="pl-main">{main}</div>
      </div>
    </>
  );
  // Public site, RK-44 / RK-43: the right column on a wide screen (the page keeps its old width; the column uses the room after it):
  // "Next game", then his game table.
  return (
    <div className="page player-page" ref={pageRef}>
      {sideW !== null && data.status === 'ok' ? (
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
              <tr key={r.g.id} className="clickable" data-click={HINTS ? OPEN_CHART : undefined} onClick={() => onOpen(r.g.id)} data-testid="game-log-row">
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
