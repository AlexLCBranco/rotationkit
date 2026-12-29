// A player's games as rotation bars: what they are drawn from, his name line, and the rows with the readout above them
// (PlayerView.tsx). The whiteboard's widgets (RK-49, src/rotakit/blocks.tsx) draw the same selection and rows their own way.

import { HINTS, OPEN_CHART } from '../app/hints.ts';
import { useState, type ReactNode } from 'react';
import { appearanceIndex, loadSchedule, loadSeasonAppearances, loadTeamGames } from '../app/data.ts';
import { dnpLabel, type DnpLabel } from '../app/dnp.ts';
import { PAGE_LINK } from '../app/kit.ts';
import { formatMin, shortDate } from '../app/labels.ts';
import { playerHref } from '../app/links.ts';
import { newestFirst } from '../app/listOrder.ts';
import { missingGames } from '../app/notLoaded.ts';
import { usePhone, useTapOutside } from '../app/phone.ts';
import { format, type Route } from '../app/route.ts';
import { IS_PRIVATE } from '../app/site.ts';
import { gameLines, stintLines, type NumberKey } from '../app/stintWords.ts';
import { teamName } from '../app/teams.ts';
import { TEAM_BY_TRI } from '../data/teams.ts';
import { withTeamByRule } from '../domain/availability.ts';
import { playerFullQ4 } from '../domain/fullQ4.ts';
import { inSet } from '../domain/gameSet.ts';
import { gameMarks, missedTag, type GameMark, type MissedTag } from '../domain/missedGames.ts';
import { missingFrom, NOT_LOADED } from '../domain/notLoaded.ts';
import { minutesTrend, playerGames, selectGames, sitCells, sitPattern, type Filters as F } from '../domain/patterns.ts';
import { playerAverages, STAT_TITLES } from '../domain/playerLine.ts';
import { usePatternNames } from '../app/patternNames.ts';
import { PATTERN_NAMES, pickedGames, pickedName, quarterBoxes, type PatternNames, type PickedPattern } from '../domain/quarterPatterns.ts';
import { restForTeam } from '../domain/rest.ts';
import { playerRR } from '../domain/restReturn.ts';
import { scheduleTags, type ScheduleTags } from '../domain/scheduleTags.ts';
import { seasonOf } from '../domain/season.ts';
import { halves, PARTS, partStints, satTheRest, secondsIn, type ShowPart } from '../domain/showPart.ts';
import { gameLineOf, stintLineOf } from '../domain/stintLine.ts';
import { periodEnd, REG_PERIODS } from '../domain/time.ts';
import type { Game, ScheduleEntry, Stint } from '../domain/types.ts';
import { AxisLabels, ZoomAxis } from './Axis.tsx';
import { BroadcastTags, GameBadge } from './GameBadge.tsx';
import { BoxScoreButton } from './GameLinks.tsx';
import { MissedBadge } from './GameSquares.tsx';
import { MINE } from '../app/watch.ts';
import { Star } from './Mine.tsx';
import { Headshot, TeamLogo } from './Headshot.tsx';
import { HelpLink } from './HelpLink.tsx';
import { TeamLink, useLinkContext } from './Links.tsx';
import { ScheduleChips } from './ScheduleChips.tsx';
import { FirstChangeLine, PlayerBand, PlayerSquares } from './PlayerBand.tsx';
import { StintPop } from './StintPop.tsx';
import { LiveLine } from './Live.tsx';
import type { LiveState } from '../app/livePoll.ts';
import { onCourtNow } from '../domain/liveWords.ts';
import { rosterOf } from './SelectionSummary.tsx';
import { describeStint, StintBars } from './Stints.tsx';

/** His team's season and everything the rows need, loaded once per player. */
export async function loadPlayerGames(season: string, team: string, player: number) {
  const [games, schedule] = await Promise.all([loadTeamGames(season, team), loadSchedule(season).catch(() => [])]);
  // RK-21: missed games are shown (squares, thin rows), so the appearance index is always loaded.
  const played = new Set(games.map((g) => g.id));
  // RK-47: only while he is with the team (a player traded away has no missing games here).
  const noData = missingGames(schedule, played, team);
  const apps = noData.length ? (await loadSeasonAppearances(season)).get(player) : undefined;
  const his = noData.filter((e) => withTeamByRule(apps, e, team));
  return { games, missing: noData, his, idx: await appearanceIndex(season, games), rest: restForTeam(schedule, team), tags: scheduleTags(schedule, team), sched: new Map(schedule.map((e) => [e.id, e])), schedule, played };
}
export type PlayerData = Awaited<ReturnType<typeof loadPlayerGames>>;

/** The games the filters pick, and what every part of the page says about them. */
export function playerSelection(data: PlayerData, season: string, team: string, player: number, filters: F, /** RK-60 */ names?: PatternNames) {
  const { games, idx, rest } = data;
  const roster = rosterOf(games, team);
  const sel = selectGames(games, season, team, filters, idx, rest);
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
    .filter((g) => seasonOf(g.id) === season && (g.home.tri === team || g.away.tri === team) && inSet(g.id, filters.set ?? 'regular'))
    .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  const tag = missedTag(teamGames, team, player, idx);
  // RK-34: the same count as the "4th quarter: rest and return" page (the team's games of the season, this set).
  const rr = playerRR(teamGames, player, team, filters.set ?? 'regular');
  // Games he was out (not in the box score) while with the team: a thin row in his list instead of a gap.
  const outRows = new Map(marks.filter((m) => m.status === 'out').map((m) => [m.game.id, m]));
  // RK-39: his averages over the selection's games he played (follows every filter).
  const avg = playerAverages(sel.games, player, team);
  const noData = missingFrom(sel, data.his, rest);
  return { ...roster, sel, rows, noData, missed, periods, trend, avg, fullQ4, rr, marks, tag, outRows, sit: IS_PRIVATE ? [] : sitCells(sitPattern(sel, player)), boxes: IS_PRIVATE ? quarterBoxes(sel, player, names) : [], fullName: anyName ?? String(player) };
}
export type PlayerSelection = ReturnType<typeof playerSelection>;

/** His list, newest first: games he is in the box score for, "out" rows for the games he missed, played games with no data yet. */
export type ListRow = PlayerSelection['rows'][number] | { out: GameMark } | { noData: ScheduleEntry };
export function playerListRows(c: PlayerSelection): ListRow[] {
  const byId = new Map(c.rows.map((r) => [r.gameId, r]));
  // RK-47: a played game with no data yet keeps its place by date
  return newestFirst<Game | ScheduleEntry>([...c.sel.games, ...c.noData]).flatMap((g): ListRow[] => {
    if (!('players' in g)) return [{ noData: g }];
    const r = byId.get(g.id);
    if (r) return [r];
    const out = c.outRows.get(g.id);
    return out ? [{ out }] : [];
  });
}

/** RK-30: photo, full name as the heading, team logo + name, and the switch between his teams this season. */
export function PlayerHead({ player, name, tag, team, season, teams }: { player: number; name: string | undefined; tag: MissedTag | null; team: string; season: string; teams?: string[] }) {
  const links = useLinkContext();
  return (
    <header className="pl-head" data-testid="player-head">
      <Headshot id={player} name={name ?? ''} />
      <div className="pl-head-text">
        <h1 className="pl-name" data-testid="player-title">
          {name ?? '…'} {MINE && name && <Star id={player} name={name} />} <MissedBadge tag={tag} />
        </h1>
        <div className="pl-team-line">
          <TeamLink team={team} className="pl-team" {...(HINTS ? {} : { title: `${teamName(team)} averages` })}>
            <TeamLogo teamId={TEAM_BY_TRI.get(team)?.id ?? 0} tri={team} />
            <span data-testid="player-team-name">{teamName(team)}</span>
          </TeamLink>
          {teams && teams.length > 1 && links && (
            <span className="team-switch" data-testid="team-switch" aria-label="His teams this season">
              <span className="muted">Teams this season:</span>
              {teams.map((t) => (
                <a key={t} href={playerHref(links, { id: player, team: t, season })} aria-current={t === team ? 'page' : undefined} data-click={HINTS ? `see his games for the ${teamName(t)}` : undefined} data-testid="team-switch-option" data-team={t}>
                  {t}
                </a>
              ))}
            </span>
          )}
        </div>
      </div>
    </header>
  );
}

/** RK-68 (private site): his team's game being played, or just over and not in our data yet. */
export interface LiveGame {
  entry: ScheduleEntry;
  state: LiveState;
  game: Game;
}

/** The readout line, his averages (private site) and one row per game. `tools`: buttons beside the readout. */
export function PlayerGames({ c: selected, player, data, team, season, filters, nav, barPoints, off, tools, show, pattern, summary, live }: { live?: LiveGame | undefined; c: PlayerSelection; player: number; data: PlayerData; team: string; season: string; filters: F; nav: (r: Route) => void; barPoints: boolean; /** RK-57: numbers switched off in a bar's pop-up. */ off?: NumberKey[] | undefined; tools?: ReactNode; /** RK-53 (private site): only this part of each game. */ show?: ShowPart | undefined; /** RK-55 (private site): only the games of this line of a First change box. */ pattern?: PickedPattern | undefined; /** RK-54 (private site): the sentence that says which games are listed; it stands in the heading band. */ summary?: ReactNode }) {
  // RK-68: its row stands on top when he is with the team and the filters would hold the game; no average counts it.
  const now = live && !pattern && [...live.game.players, ...(live.game.inactive ?? [])].some((p) => p.id === player && p.team === team) && missingFrom(selected.sel, [live.entry], data.rest).length ? live : null;
  const c = now && now.game.periods > selected.periods ? { ...selected, periods: now.game.periods } : selected;
  const phone = usePhone();
  const [hover, setHover] = useState<{ game: string; stint: Stint; pts: number | null; bar?: Element | undefined } | null>(null);
  useTapOutside(IS_PRIVATE && !!hover, () => [hover?.bar], () => setHover(null));

  // RK-53: a zoomed part is drawn over the whole width; its Min and average count that part only.
  const part = show ? PARTS[show] : null;
  const total = part ? part.to : periodEnd(c.periods);
  const byId = new Map([...c.sel.games, ...(now ? [now.game] : [])].map((g) => [g.id, g]));
  const boxOf = (id: string) => byId.get(id)?.players.find((p) => p.id === player && p.team === team);
  // RK-57: a bar's three lines
  const barLines = (h: { game: string; stint: Stint; pts: number | null }) => stintLines(h.stint, h.pts, stintLineOf(byId.get(h.game), boxOf(h.game), h.stint), off);
  // RK-55: a picked line of a First change box: the rows are its games only (the boxes and averages stay as they are)
  const only = pattern ? pickedGames(c.boxes, pattern) : null;
  const picks = { picked: pattern, href: (p: PickedPattern | undefined) => format({ view: 'player', team, player, season, filters, show, pattern: p }) };
  const names = usePatternNames();
  const chip = pattern && (
    <a className="qp-chip" href={picks.href(undefined)} title={`${names[pattern.kind]?.trim() ? `${PATTERN_NAMES[pattern.kind]}\n` : ''}Show all games again`} data-click={HINTS ? 'show all games again' : undefined} data-testid="pattern-chip" data-capture-exclude="true">
      {pickedName(pattern, names)} <span aria-hidden>×</span>
    </a>
  );
  const rows = playerListRows(c).filter((r) => !only || ('gameId' in r && only.has(r.gameId)));
  const opp = (tri: string, cls?: string) => (
    <TeamLink team={tri} className={cls}>
      {tri}
    </TeamLink>
  );
  return (
    <>
      {IS_PRIVATE ? (
        <>
          {hover?.bar && <StintPop over={hover.bar} lines={barLines(hover)} click={HINTS && !phone ? OPEN_CHART : null} />}
          {phone && (
            <>
              {summary}
              <FirstChangeLine c={c} picks={picks} />
              <PlayerSquares c={c} player={player} team={team} only={only} />
              {chip}
              <div className="pl-readout-bar">{tools}</div>
            </>
          )}
        </>
      ) : (
      <div className="pl-readout-bar" data-testid="player-bar">
        <div className="readout" aria-live="polite" data-testid="readout">
          {hover ? describeStint(hover.stint, hover.pts) : <span className="muted">Hover or tap a stint for details. Click a game to open it.</span>}
        </div>
        {tools}
      </div>
      )}
      {c.rows.length === 0 && c.outRows.size === 0 && c.noData.length === 0 && !now ? (
        <>
          {IS_PRIVATE && !phone && summary}
          <p className="muted">He has no games in this selection.</p>
        </>
      ) : (
        <div className={`grid player-grid${IS_PRIVATE ? ' big-bars' : ''}${part ? ' zoomed' : ''}`} data-testid="player-grid">
          {IS_PRIVATE && !phone ? <PlayerBand c={c} player={player} team={team} show={show} summary={summary} picks={picks} only={only} chip={chip} /> : (
          <>
          <div className="gh name">Game{IS_PRIVATE && <> <HelpLink section="schedule" /></>}</div>
          <div className="gh strip">
            {part ? <ZoomAxis periods={part.periods} /> : <AxisLabels periods={c.periods} />}
          </div>
          <div className="gh num" data-testid="min-head" title={part ? `Minutes he played in the ${part.words} of this game` : undefined}>{part ? `${part.words} min` : 'MIN'}</div>
          {/* RK-39: his box-score line for each game */}
          {(['PTS', 'REB', 'AST'] as const).map((k) => (
            <div key={k} className="gh num pv-stat" title={STAT_TITLES[k]}>
              {k}
            </div>
          ))}
          </>
          )}
          {/* RK-54: one dashed line at halftime, down all rows */}
          {IS_PRIVATE && !part && <div className="half-line" aria-hidden data-testid="half-line"><i style={{ left: `${(PARTS.h2.from / total) * 100}%` }} /></div>}
          {only && !rows.length && <p className="muted qp-empty">No game like this with these filters.</p>}
          {now && (
            <LiveRow
              live={now}
              player={player}
              him={boxOf(now.game.id)}
              team={team}
              tags={data.tags.get(now.game.id)}
              opp={opp}
              open={() => nav({ view: 'game', game: now.game.id, team, season, filters })}
              href={format({ view: 'game', game: now.game.id, team, season, filters })}
              part={part}
              bars={(p) => (
                <StintBars
                  stints={show ? partStints(p.stints, null, show).stints : p.stints}
                  total={total}
                  {...(part ? { from: part.from } : {})}
                  periods={part ? REG_PERIODS : c.periods}
                  labels
                  opens
                  big={!phone}
                  pts={show ? partStints(p.stints, p.ptsS ?? p.stints.map(() => 0), show).pts : (p.ptsS ?? p.stints.map(() => 0))}
                  barPoints={barPoints}
                  active={hover?.game === now.game.id ? hover.stint : null}
                  onHover={(s, pts, bar) => setHover(s ? { game: now.game.id, stint: s, pts, bar } : null)}
                  onLeave={() => setHover(null)}
                />
              )}
            />
          )}
          {rows.map((r) => 'noData' in r ? (
            <NoDataRow key={r.noData.id} e={r.noData} tags={data.tags.get(r.noData.id)} team={team} opp={opp} />
          ) : 'out' in r ? (
            <OutRow key={r.out.game.id} m={r.out} tags={data.tags.get(r.out.game.id)} team={team} season={season} filters={filters} nav={nav} opp={opp} />
          ) : (
            <div
              className="row clickable"
              key={r.gameId}
              data-testid="game-row"
              data-game={r.gameId}
              data-click={HINTS ? OPEN_CHART : undefined}
              onClick={() => nav({ view: 'game', game: r.gameId, team, season, filters: filters })}
            >
              <span className="name pv-game">
                <span className="pv-when">
                  <a className="link" {...PAGE_LINK} href={format({ view: 'game', game: r.gameId, team, season, filters: filters })} onClick={(e) => e.stopPropagation()}>
                    {shortDate(r.date)} {r.home ? 'vs' : '@'}
                  </a>{' '}
                  {opp(r.opponent)}
                  {(() => {
                    // RK-41 (private site): the game's box score
                    const g = c.sel.games.find((x) => x.id === r.gameId);
                    return g ? <> <BoxScoreButton inList date={g.date} away={g.away.tri} home={g.home.tri} /></> : null;
                  })()}
                </span>
                <RowMarks tags={data.tags.get(r.gameId)} />
                {/* RK-28: every tag shown whole; the column widens on a computer, a phone puts them on a second line */}
                <span className="pv-tags" data-testid="pv-tags">
                {(() => {
                  const g = c.sel.games.find((x) => x.id === r.gameId);
                  return g ? <GameBadge g={g} compact /> : null;
                })()}
                <BroadcastTags tv={data.sched.get(r.gameId)?.tv} cup={data.sched.get(r.gameId)?.cup} id={r.gameId} label={data.sched.get(r.gameId)?.label} />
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
                    stints={part && show ? partStints(r.stints, null, show).stints : r.stints}
                    total={total}
                    {...(part ? { from: part.from, closing: satTheRest(byId.get(r.gameId)!, team, r.stints) } : {})}
                    periods={part ? REG_PERIODS : c.periods}
                    labels
                    opens
                    big={IS_PRIVATE && !phone}
                    pts={stintPtsOf(byId.get(r.gameId), r, show)}
                    barPoints={barPoints}
                    active={hover?.game === r.gameId ? hover.stint : null}
                    onHover={(s, pts, bar) => setHover(s ? { game: r.gameId, stint: s, pts, bar } : null)}
                    {...(IS_PRIVATE ? { onLeave: () => setHover(null) } : {})}
                  />
                ) : (
                  <DnpTag label={dnpLabel(r.reason, r.reasonDetail)} />
                )}
              </div>
              <div className="num" data-testid="pv-min" title={IS_PRIVATE && !phone && r.played ? gameLines(boxOf(r.gameId)!, gameLineOf(byId.get(r.gameId)!, boxOf(r.gameId)!)) : undefined}>{r.played ? formatMin(part ? secondsIn(r.stints, part.from, part.to) : r.min) : '—'}</div>
              {IS_PRIVATE && <Halves of={r.played ? halves(r.stints) : null} />}
              <div className="num pv-stat" data-testid="pv-pts">{r.played ? r.pts : '—'}</div>
              <div className="num pv-stat" data-testid="pv-reb">{r.played ? r.reb : '—'}</div>
              <div className="num pv-stat" data-testid="pv-ast">{r.played ? r.ast : '—'}</div>
              {/* phone: the three numbers fold into one line under the row */}
              {r.played && <div className="pv-statline muted" data-testid="pv-statline">{IS_PRIVATE && `1st half ${formatMin(halves(r.stints)[0])} · 2nd half ${formatMin(halves(r.stints)[1])} · `}{r.pts} pts · {r.reb} reb · {r.ast} ast</div>}
            </div>
          ))}
        </div>
      )}
    </>
  );
}

/** RK-68: the game being played: the LIVE line and the score over his row, his bars up to the current clock. */
function LiveRow({ live, player, him, team, tags, opp, open, href, part, bars }: { live: LiveGame; player: number; him: Game['players'][number] | undefined; team: string; tags: ScheduleTags | undefined; opp: (tri: string) => ReactNode; open: () => void; href: string; part: (typeof PARTS)[ShowPart] | null; bars: (p: Game['players'][number]) => ReactNode }) {
  const g = live.game;
  const home = g.home.tri === team;
  const out = g.inactive?.find((p) => p.id === player);
  const on = him && onCourtNow(g, him);
  const played = !!him?.stints.length;
  const min = !him ? 0 : part ? secondsIn(him.stints, part.from, part.to) : totalOf(him.stints);
  return (
    <>
      <div className="live-head" data-testid="live-head">
        <strong data-testid="live-score">
          {g.away.tri} {g.away.score} @ {g.home.tri} {g.home.score}
        </strong>{' '}
        <LiveLine live={live.state} />
        {on !== null && on !== undefined && !live.state.failed && <span data-testid="live-where">{on ? 'on the court now' : 'on the bench now'}</span>}
      </div>
      <div className="row clickable live-row" data-testid="live-row" data-game={g.id} data-click={HINTS ? OPEN_CHART : undefined} onClick={open}>
        <span className="name pv-game">
          <span className="pv-when">
            <a className="link" {...PAGE_LINK} href={href} onClick={(e) => e.stopPropagation()}>
              {shortDate(g.date)} {home ? 'vs' : '@'}
            </a>{' '}
            {opp(home ? g.away.tri : g.home.tri)}
          </span>
          <RowMarks tags={tags} />
        </span>
        <div className="strip">{played ? bars(him) : him ? g.soFar === undefined ? <DnpTag label={dnpLabel(him.reason, him.reasonDetail)} /> : <span className="muted">He has not played yet.</span> : <DnpTag label={dnpLabel(out?.reason, out?.reasonDetail, true)} />}</div>
        <div className="num" data-testid="live-min">{played ? formatMin(min) : '—'}</div>
        <Halves of={played ? halves(him.stints) : null} />
        <div className="num pv-stat">{played ? him.pts : '—'}</div>
        <div className="num pv-stat">{played ? him.reb : '—'}</div>
        <div className="num pv-stat">{played ? him.ast : '—'}</div>
        {played && <div className="pv-statline muted">{`1st half ${formatMin(halves(him.stints)[0])} · 2nd half ${formatMin(halves(him.stints)[1])} · ${him.pts} pts · ${him.reb} reb · ${him.ast} ast`}</div>}
      </div>
    </>
  );
}
const totalOf = (stints: readonly Stint[]) => stints.reduce((x, [s, e]) => x + e - s, 0);

/** RK-54 (private site, a computer): his minutes in each half, small, after Min. */
function Halves({ of }: { of: [number, number] | null }) {
  return (
    <>
      {([0, 1] as const).map((i) => (
        <div key={i} className="num pv-half" data-testid={`pv-half-${i + 1}`}>
          {of ? formatMin(of[i]) : '—'}
        </div>
      ))}
    </>
  );
}

/** Points in each of his stints (of the part shown); null = the game file has none. */
function stintPtsOf(g: Game | undefined, r: PlayerSelection['rows'][number], show: ShowPart | undefined): number[] | null {
  if (!g?.stintPts) return null;
  const pts = r.ptsS ?? r.stints.map(() => 0);
  return show ? partStints(r.stints, pts, show).pts : pts;
}

/** DNP / inactive reason tag (src/app/dnp.ts) with the source's detail. */
export function DnpTag({ label }: { label: DnpLabel }) {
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
    <div className="row clickable out-row" data-testid="out-row" data-game={m.game.id} data-click={HINTS ? OPEN_CHART : undefined} onClick={() => nav(to)}>
      <span className="name">
        <span className="pv-when">
          <a className="link" {...PAGE_LINK} href={format(to)} onClick={(e) => e.stopPropagation()}>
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
      {IS_PRIVATE && <Halves of={null} />}
      <div className="num pv-stat">—</div>
      <div className="num pv-stat">—</div>
      <div className="num pv-stat">—</div>
    </div>
  );
}
