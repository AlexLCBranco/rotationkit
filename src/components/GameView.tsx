import { HINTS } from '../app/hints.ts';
import { useEffect, useMemo, useRef, useState } from 'react';
import { loadGame, loadIndex, loadSchedule } from '../app/data.ts';
import { useAsync, useDataVersion } from '../app/hooks.ts';
import { isOn, LIVE, soonOrOn, useLive } from '../app/live.ts';
import { liveWait } from './Live.tsx';
import { Q4_START } from '../domain/q4.ts';
import { longDate } from '../app/labels.ts';
import { format, here, parse, type Nav, type Route } from '../app/route.ts';
import { teamName } from '../app/teams.ts';
import { scheduleTags } from '../domain/scheduleTags.ts';
import { GameBody, GameHeader, QualityWarning, type ChartSettings } from './GameBody.tsx';
import { GameList, UPCOMING_GAMES, type ListGame, type UpcomingGame } from './GameList.tsx';
import { TEAM_BY_TRI } from '../data/teams.ts';
import { Q4View } from './Q4View.tsx';
import { PageRows, Row, SeasonChips, Switch } from './PageRows.tsx';
import { TeamPicker } from './TeamPicker.tsx';
import { GAME_HOWS } from '../app/nav.ts';
import { SettingsMenu } from './ReadoutMenu.tsx';
import { loadReadout, saveReadout } from '../app/readoutSettings.ts';
import { seasonOf } from '../domain/season.ts';
import type { Game, ScheduleEntry } from '../domain/types.ts';
import { type Cursor } from './GameChart.tsx';
import { remember } from '../app/hooks.ts';
import { usePhone } from '../app/phone.ts';
import { missingGames } from '../app/notLoaded.ts';
import { dayNeighbours, finishedOfDay } from '../domain/slate.ts';
import { HelpLink } from './HelpLink.tsx';

interface Props {
  seasons: string[];
  season: string;
  route: Extract<Route, { view: 'game' }>;
  nav: Nav;
  rememberedTeam?: string | null;
}

const plays = (e: { home: string; away: string }, t: string) => e.home === t || e.away === t;

/** RK-68: this game's line in the schedule when it is on (or starts soon) and has no data yet. */
async function liveEntryOf(season: string, id: string): Promise<ScheduleEntry | undefined> {
  const has = new Set((await loadIndex(season)).map((e) => e.id));
  if (has.has(id)) return undefined;
  return (await loadSchedule(season).catch(() => [])).find((e) => e.id === id && soonOrOn(e, has));
}

export function GameView({ seasons, season, route, nav, rememberedTeam }: Props) {
  const gameSeason = route.game === 'latest' ? season : seasonOf(route.game);
  const tab = route.tab ?? 'games';
  const version = useDataVersion();
  const meta = useAsync(() => Promise.all([loadIndex(gameSeason), loadSchedule(gameSeason).catch(() => null)]), [gameSeason, version]);
  // `latest` = the team's most recent finished game in the season.
  const id =
    route.game !== 'latest'
      ? route.game
      : meta.status === 'ok'
        ? ([...meta.value[0]].reverse().find((e) => !route.team || plays(e, route.team))?.id ?? null)
        : undefined;
  const loaded = useAsync(async () => {
    if (!id) throw new Error('none');
    if (LIVE && (await liveEntryOf(gameSeason, id))) throw new Error('no data yet'); // RK-68: there is no file to ask for
    return loadGame(seasonOf(id), id);
  }, [id, version]);
  // RK-68 (private site): a game being played (or about to start): asked once a minute while this page is in view.
  const entry = useMemo(() => {
    if (!LIVE || meta.status !== 'ok' || !id) return null;
    const has = new Set(meta.value[0].map((e) => e.id));
    return meta.value[1]?.find((e) => e.id === id && soonOrOn(e, has)) ?? null;
  }, [meta, id]);
  const live = useLive(entry, gameSeason);
  const liveGame = entry && live.answer && live.answer.state !== 'soon' ? live.answer.game : null;
  // While the next game loads, keep showing the previous one (no blank flash when stepping through games).
  const last = useRef<Game | null>(null);
  if (loaded.status === 'ok') last.current = loaded.value;
  if (liveGame) last.current = liveGame;
  const g = loaded.status === 'ok' ? loaded.value : liveGame ? liveGame : loaded.status === 'loading' && id !== null ? last.current : null;
  const [cursor, setCursor] = useState<Cursor | null>(null);
  const [trouble, setTrouble] = useState(() => remember('rk.trouble') !== '0');
  useEffect(() => void remember('rk.trouble', trouble ? '1' : '0'), [trouble]);
  useEffect(() => setCursor(null), [g?.id]);

  // Whose games the list shows: the URL's team if it played, else the remembered team if it played, else home.
  const fresh = loaded.status === 'ok' ? loaded.value : liveGame;
  // The selected team (URL, else remembered) when it played this game: its list, and its rows first in the chart.
  const selected = fresh ? ([route.team, rememberedTeam].find((t): t is string => !!t && (fresh.home.tri === t || fresh.away.tri === t)) ?? null) : null;
  const team = fresh ? (selected ?? fresh.home.tri) : (route.team ?? rememberedTeam ?? null);
  // URL names the actual game (so "latest" becomes bookmarkable) and the selected team (so deep links keep its order);
  // with no selected team it carries none, and the chart keeps away-first.
  useEffect(() => {
    if (fresh && (route.game !== fresh.id || route.team !== selected || route.season !== gameSeason)) {
      // Skip if the user navigated since this render (e.g. picked another team): never overwrite their choice.
      const live = parse(here());
      if (live.view !== 'game' || live.game !== route.game || (live.team && live.team !== route.team)) return;
      nav({ ...route, game: fresh.id, team: selected, season: gameSeason }, { replace: true });
    }
  }, [fresh, selected, gameSeason, route, nav]);

  const picker = useMemo(() => {
    if (meta.status !== 'ok' || !team) return null;
    const [index, schedule] = meta.value;
    const sched = schedule ?? index;
    const ours = scheduleTags(sched, team);
    const labels = new Map((schedule ?? []).map((e) => [e.id, e.label]));
    const games: ListGame[] = index
      .filter((e) => plays(e, team))
      .map((e) => {
        const home = e.home === team;
        return {
          id: e.id,
          date: e.date,
          team,
          teamId: home ? e.hid : e.aid,
          opp: home ? e.away : e.home,
          oppId: home ? e.aid : e.hid,
          home,
          us: home ? e.hs : e.as,
          them: home ? e.as : e.hs,
          flagged: !!e.flagged,
          tags: ours.get(e.id),
          tv: e.tv,
          cup: e.cup,
          label: labels.get(e.id),
        };
      })
      .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id)); // oldest first
    // The next few games on the schedule (not played yet): shown under the list, not openable.
    const played = new Set(index.map((e) => e.id));
    const noData = missingGames(schedule, played, team);
    const noDataIds = new Set(noData.map((e) => e.id));
    const row = (e: ScheduleEntry): UpcomingGame => {
      const home = e.home === team;
      const opp = home ? e.away : e.home;
      return { id: e.id, date: e.date, team, teamId: TEAM_BY_TRI.get(team)?.id ?? 0, opp, oppId: TEAM_BY_TRI.get(opp)?.id ?? 0, home, status: e.status, on: isOn(e, played), label: e.label, tags: ours.get(e.id), tv: e.tv, cup: e.cup };
    };
    const upcoming: UpcomingGame[] = (schedule ?? [])
      .filter((e) => plays(e, team) && !noDataIds.has(e.id) && e.status !== 'final' && !played.has(e.id) && !e.id.startsWith('001') && !e.id.startsWith('003'))
      .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id))
      .slice(0, UPCOMING_GAMES)
      .map(row);
    return { games, sched, ours, upcoming, missing: noData.map(row) };
  }, [meta, team]);
  // The game being opened (not the one still on screen while it loads), so quick ↑/↓ or ◀ ▶ never skip or repeat.
  const current = id ?? g?.id ?? null;
  const pos = picker && current ? picker.games.findIndex((x) => x.id === current) : -1;
  const older = picker && pos > 0 ? picker.games[pos - 1] : picker && entry ? picker.games.at(-1) : undefined;
  const newer = picker && pos >= 0 ? picker.games[pos + 1] : undefined;
  // Leaving the day's games (team list, ◀ ▶, team or season change) drops the By day context.
  const open = (id: string) => {
    setPhoneList(false);
    nav({ ...route, game: id, team, season: gameSeason, day: null });
  };
  const pickTeam = (t: string) => nav({ ...route, game: 'latest', team: t, season: gameSeason, day: null });
  const pickSeason = (x: string) => nav({ ...route, game: 'latest', team, season: x, day: null });
  // Arrived from By day: walk that day's finished games (tip-time order), keeping the side (home / away) clicked.
  const dayNav = useMemo(() => {
    const date = route.day;
    if (!date || meta.status !== 'ok' || !current) return null;
    const day = finishedOfDay(meta.value[0], meta.value[1], date);
    if (!day.some((x) => x.id === current)) return null;
    return { date, ...dayNeighbours(day, current, selected ?? route.team) };
  }, [route.day, route.team, meta, current, selected]);
  const dayRoute = (date: string | null): Route => ({ view: 'day', team, season: gameSeason, filters: route.filters, day: { date, noBlowouts: false } });
  const [collapsed, setCollapsed] = useState(() => remember('rk.list') === 'collapsed');
  useEffect(() => void remember('rk.list', collapsed ? 'collapsed' : 'open'), [collapsed]);
  // Phone (RK-4): the game comes first; the list stays folded behind "☰ Games" until tapped, and folds again once a
  // game is picked. It then lies in the page (no scroll box of its own). Desktop keeps its remembered state.
  const phone = usePhone();
  const [phoneList, setPhoneList] = useState(false);
  const listShown = phone ? phoneList : !collapsed;
  // RK-24: the chart's switches live in ⚙ Settings on the nav line (remembered per browser, as before).
  const [compact, setCompact] = useState(() => remember('rk.compact') === '1');
  useEffect(() => void remember('rk.compact', compact ? '1' : '0'), [compact]);
  const [showUsual, setShowUsual] = useState(() => remember('rk.usual') !== '0');
  useEffect(() => void remember('rk.usual', showUsual ? '1' : '0'), [showUsual]);
  const [readout, setReadout] = useState(loadReadout);
  const settings: ChartSettings = { trouble, compact, showUsual, readout };
  const setListShown = (on: boolean) => (phone ? setPhoneList(on) : setCollapsed(!on));

  return (
    <div className={`page main-screen${tab === 'q4' ? ' q4-page' : ''}`}>
      <PageRows
        line={
          <>
            <Row label="Season">
              <SeasonChips seasons={seasons} season={gameSeason} onChange={pickSeason} />
            </Row>
            <Row label="View">
              <Switch label="View" testId="how" idPrefix="how" value={tab} options={GAME_HOWS} onChange={(h) => nav({ ...route, game: current ?? route.game, tab: h })} />
            </Row>
            <span className="game-nav" data-testid="game-nav">
                {!listShown && (
                  <>
                    <button className="gl-expand" onClick={() => setListShown(true)} title={phone ? undefined : 'Show the game list'} data-testid="list-expand">
                      ☰ Games{phone && picker ? ` (${picker.games.length})` : ''}
                    </button>
                  </>
                )}
                {/* always there (disabled while the list loads), so nothing in the row moves when it arrives */}
                {(
                  <>
                    <button className="gp-arrow" disabled={!older} onClick={() => older && open(older.id)} title="Previous (older) game" data-click={HINTS ? 'open the game before this one' : undefined} data-testid="prev-game">
                      ◀
                    </button>
                    <button className="gp-arrow" disabled={!newer} onClick={() => newer && open(newer.id)} title="Next (newer) game" data-click={HINTS ? 'open the game after this one' : undefined} data-testid="next-game">
                      ▶
                    </button>
                    <span className="muted game-count" data-testid={picker && pos >= 0 ? 'game-count' : undefined}>
                      {picker && pos >= 0 ? (phone ? `${pos + 1} of ${picker.games.length}` : `Game ${pos + 1} of ${picker.games.length} · ${gameSeason}`) : ''}
                    </span>
                  </>
                )}
                {tab === 'games' && (
                  <SettingsMenu
                    value={readout}
                    onChange={(r) => {
                      setReadout(r);
                      saveReadout(r);
                    }}
                    toggles={
                      <>
                        <label className="toggle">
                          <input type="checkbox" checked={trouble} onChange={(e) => setTrouble(e.target.checked)} />
                          <span>Foul trouble colors</span>
                          <HelpLink section="fouls" />
                        </label>
                        <label className="toggle" title="Faint outline of each player's usual stints over his team's previous 10 games (this one excluded)">
                          <input type="checkbox" checked={showUsual} onChange={(e) => setShowUsual(e.target.checked)} data-testid="usual-toggle" />
                          <span>Usual</span>
                          <HelpLink section="usual" />
                        </label>
                        <label className="toggle" title="Only players who played, thinner rows and one time axis: both teams on one screen">
                          <input type="checkbox" checked={compact} onChange={(e) => setCompact(e.target.checked)} data-testid="compact-toggle" />
                          <span>Compact (both teams)</span>
                        </label>
                      </>
                    }
                  />
                )}
                {dayNav && (
                  <span className="day-nav" data-testid="day-nav">
                    <button className="link" disabled={!dayNav.prev} onClick={() => dayNav.prev && nav({ ...route, game: dayNav.prev.id, team: dayNav.prev.team, season: gameSeason, day: dayNav.date })} data-click={HINTS ? 'open the game listed before this one that day' : undefined} data-testid="day-prev">
                      ← previous game
                    </button>
                    <span className="muted">|</span>
                    <button className="link" disabled={!dayNav.next} onClick={() => dayNav.next && nav({ ...route, game: dayNav.next.id, team: dayNav.next.team, season: gameSeason, day: dayNav.date })} data-click={HINTS ? 'open the game listed after this one that day' : undefined} data-testid="day-next">
                      next game →
                    </button>
                    <a className="link" href={format(dayRoute(dayNav.date))} data-testid="day-back">
                      Back to {longDate(dayNav.date)}
                    </a>
                  </span>
                )}
            </span>
            <Row label="Team">
              <TeamPicker team={team} onChange={pickTeam} />
            </Row>
          </>
        }
      />
      <div className={`gv-layout${listShown ? '' : ' collapsed'}`}>
        {/* the list's place is kept while it loads (no layout shift) */}
        {listShown && (
          <GameList
            games={picker?.games ?? []}
            upcoming={picker?.upcoming ?? []}
            {...(picker ? { missing: picker.missing } : {})}
            selected={current}
            onSelect={open}
            season={gameSeason}
            onCollapse={() => setListShown(false)}
            phone={phone}
            matchupHref={(opp) => format({ view: 'team', team, season: gameSeason, filters: { ...route.filters, window: 10 }, vs: opp })}
          />
        )}
        <div className="gv-main">
          {!g && (meta.status === 'loading' || loaded.status === 'loading') && id !== null && <p className="muted">Loading…</p>}
          {id === null && (
            <p className="muted" data-testid="no-games">
              No {route.team ? teamName(route.team) : ''} games in {gameSeason} yet.
            </p>
          )}
          {meta.status === 'error' && <p className="error">Could not load games: {meta.error}</p>}
          {entry && !liveGame && loaded.status !== 'ok' && (
            <p className="muted" data-testid="live-wait">
              <strong>
                {teamName(entry.away)} @ {teamName(entry.home)}
              </strong>{' '}
              · {longDate(entry.date)}
              <br />
              {liveWait(live, entry.tip)}
            </p>
          )}
          {loaded.status === 'error' && id && !entry && meta.status !== 'loading' && <p className="error">Could not load game: {loaded.error}</p>}
          {g && picker && team && (g.home.tri === team || g.away.tri === team) && (
            <GameHeader g={g} live={liveGame && g === liveGame ? live : undefined} team={team} label={picker.games.find((x) => x.id === g.id)?.label} entry={meta.status === 'ok' ? meta.value[0].find((e) => e.id === g.id) : undefined} ours={picker.ours.get(g.id)} theirs={scheduleTags(picker.sched, g.home.tri === team ? g.away.tri : g.home.tri).get(g.id)} />
          )}
          {g && tab === 'games' && <GameBody g={g} settings={settings} cursor={cursor} setCursor={setCursor} first={selected} />}
          {g && tab === 'q4' && g.soFar !== undefined && g.soFar <= Q4_START && (
            <p className="muted" data-testid="live-no-q4">
              The 4th quarter has not started yet.
            </p>
          )}
          {g && tab === 'q4' && !(g.soFar !== undefined && g.soFar <= Q4_START) && (
            <>
              <QualityWarning g={g} />
              <Q4View g={g} trouble={trouble} setTrouble={setTrouble} first={selected} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
