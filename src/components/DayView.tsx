// Home (RK-20; "/" or "/?date=YYYY-MM-DD", formerly the By day tab, whose old address /games?view=day&date=… still
// opens it): HomeTop.tsx on top, then one card per game of the day (tip-time order) with both
// teams' closers, full-Q4 marks and coach's-decision DNPs; beside them the day's Q4 minutes leaders.
// Clicking a team's half of a card opens that game with that team first and the day as context (prev / next game).

import { useCallback, useMemo } from 'react';
import { loadGame, loadIndex, loadQuarters, loadSchedule } from '../app/data.ts';
import { useAsync } from '../app/hooks.ts';
import { missingGames } from '../app/notLoaded.ts';
import { isOn } from '../app/live.ts';
import { NOT_LOADED } from '../domain/notLoaded.ts';
import { formatMin, longDate } from '../app/labels.ts';
import { cardFive, Q4_LEADERS, TIDY } from '../app/explain.ts';
import { format, type DayQuery, type Nav, type Route } from '../app/route.ts';
import { TEAM_BY_TRI } from '../data/teams.ts';
import { scheduleTags } from '../domain/scheduleTags.ts';
import { cardSide, dayQ4Leaders, slateDates, slateDay, tipLabel, type SlateGame } from '../domain/slate.ts';
import { REG_PERIODS } from '../domain/time.ts';
import type { Game } from '../domain/types.ts';
import { DateBar, NoBlowoutsToggle } from './DateBar.tsx';
import { BoxScoreButton } from './GameLinks.tsx';
import { BroadcastTags } from './GameBadge.tsx';
import { Headshot, TeamCellLogo, TeamLogo } from './Headshot.tsx';
import { PlayerLink, TeamLink } from './Links.tsx';
import { ScheduleChips } from './ScheduleChips.tsx';
import { PageRows, Row, SeasonChips } from './PageRows.tsx';
import { HelpLink, TipQ } from './HelpLink.tsx';
import { HomeTop } from './HomeTop.tsx';
import { MyPlayers } from './MyPlayers.tsx';
import { IS_PRIVATE } from '../app/site.ts';
import { KeyQ } from './Legend.tsx';
import { CopyButton } from './CopyButton.tsx';
import { gameCopyTitle } from '../domain/copyTitle.ts';

interface Props {
  seasons: string[];
  season: string;
  rememberedTeam: string | null;
  route: Extract<Route, { view: 'day' }>;
  nav: Nav;
}

/** Game page link from By day: that team first, the day kept for previous / next game and the back link. */
export const dayGameRoute = (id: string, team: string, season: string, date: string, filters: Route['filters']): Route => ({ view: 'game', game: id, team, season, filters, day: date });

export function DayView({ seasons, season, route, nav, rememberedTeam }: Props) {
  const q = route.day;
  const meta = useAsync(() => Promise.all([loadIndex(season), loadSchedule(season).catch(() => null), loadQuarters(season)]), [season]);
  const set = useCallback((patch: Partial<DayQuery>, s?: string) => nav({ ...route, season: s ?? season, day: { ...q, ...patch } }), [nav, route, season, q]);

  const c = useMemo(() => {
    if (meta.status !== 'ok') return null;
    const [index, schedule, quarters] = meta.value;
    const { dates, latestFinished: latestLoaded } = slateDates(index, schedule);
    // RK-47: a played game with no data yet is one of the latest games too: its card says so.
    const noData = missingGames(schedule, new Set(index.map((e) => e.id)));
    const latestFinished = noData.reduce((d, e) => (d === null || e.date > d ? e.date : d), latestLoaded);
    const date = q.date && dates.includes(q.date) ? q.date : (latestFinished ?? dates[dates.length - 1] ?? null);
    const games = date ? slateDay(index, schedule, date) : [];
    const sched = schedule ?? index;
    const tags = new Map<string, ReturnType<typeof scheduleTags>>();
    const tagsOf = (t: string, id: string) => (tags.get(t) ?? tags.set(t, scheduleTags(sched, t)).get(t)!).get(id);
    const home = latestFinished ?? dates[dates.length - 1] ?? null;
    const loaded = new Set(index.map((e) => e.id));
    const on = new Set((schedule ?? []).filter((e) => isOn(e, loaded)).map((e) => e.id)); // RK-68
    return { on, dates, date, home, latest: date === latestFinished, games, noData: new Set(noData.map((e) => e.id)), tagsOf, leaders: date ? dayQ4Leaders(quarters, date, q.noBlowouts) : [] };
  }, [meta, q.date, q.noBlowouts]);

  const finishedIds = c ? c.games.filter((g) => g.finished).map((g) => g.id) : [];
  const files = useAsync(async () => new Map((await Promise.all(finishedIds.map((id) => loadGame(season, id)))).map((g) => [g.id, g])), [season, finishedIds]);
  const onDate = useCallback((d: string) => set({ date: d }), [set]);
  // RK-35: "Today" landing on the page's own first day drops the date from the address (no stale ?date=).
  const home = c?.home ?? null;
  const onToday = useCallback((d: string) => set({ date: d === home ? null : d }), [set, home]);
  const open = (id: string, t: string) => c?.date && nav(dayGameRoute(id, t, season, c.date, route.filters));
  const gameHref = (id: string, t: string) => (c?.date ? format(dayGameRoute(id, t, season, c.date, route.filters)) : '#');

  return (
    <div className="page wide">
      <HomeTop route={route} season={season} rememberedTeam={rememberedTeam} nav={nav} />
      {IS_PRIVATE && <MyPlayers seasons={seasons} />}
      <h2 className="home-games-title" data-testid="home-games-title">
        {c?.date ? (c.latest ? 'Latest games' : `Games on ${longDate(c.date)}`) : 'Games'}
      </h2>
      <PageRows
        line={
          <>
            <Row label="Season">
              <SeasonChips seasons={seasons} season={season} onChange={(s) => set({ date: null }, s)} />
            </Row>
            {c && (
              <Row label="Day">
                <DateBar dates={c.dates} date={c.date} asked={q.date} onDate={onDate} onToday={onToday} arrowKeys testPrefix="dv" />
              </Row>
            )}
          </>
        }
      />
      {meta.status === 'loading' && <p className="muted">Loading…</p>}
      {meta.status === 'error' && <p className="error">Could not load: {meta.error}</p>}
      {c && (
        <div className="dv-layout">
          <div className="dv-key-line">
          <KeyQ question="What do the marks mean" testId="dv-key">
          <div className="dv-key">
            {TIDY && <span data-testid="dv-key-five">The five names: {cardFive(c.games.some((g) => (g.entry?.periods ?? 0) > REG_PERIODS))}</span>}
            <span>
              <span className="fq-mark">Q4</span> played the whole 4th quarter <HelpLink section="fullq4" />
            </span>
            <span>
              <span className="dnp-tag cd">DNP – CD</span> did not play, coach's decision <HelpLink section="dnp" />
            </span>
            <span>
              <span className="chip-tag b2b2">B2B 2</span> schedule tags <HelpLink section="schedule" />
            </span>
          </div>
          </KeyQ>
          </div>
          <section className="dv-cards" aria-label="Games of the day">
            {c.games.length === 0 && <p className="muted">No games.</p>}
            {c.games.map((sg) => (
              <GameCard key={sg.id} on={c.on.has(sg.id)} sg={sg} noData={c.noData.has(sg.id)} g={files.status === 'ok' ? files.value.get(sg.id) : undefined} tagsOf={c.tagsOf} open={open} />
            ))}
          </section>
          <section className="dv-leaders" aria-label="Q4 minutes leaders of the day">
            <h2>
              Q4 minutes leaders <span className="muted">· {c.date ? longDate(c.date) : ''}</span>
              {TIDY && <TipQ text={Q4_LEADERS} testId="dv-leaders-note" />}
            </h2>
            <div className="dv-leaders-opts">
              <NoBlowoutsToggle checked={q.noBlowouts} onChange={(b) => set({ noBlowouts: b })} label="No blowouts" />
            </div>
            {!TIDY && <p className="muted ld-note">{Q4_LEADERS}</p>}
            {c.leaders.length === 0 ? (
              <p className="muted" data-testid="dv-leaders-empty">
                {c.games.some((g) => c.noData.has(g.id)) ? `${NOT_LOADED}.` : 'No finished games.'}
              </p>
            ) : (
              <div className="table-wrap">
              <table className="tbl" data-testid="dv-leaders">
                <thead>
                  <tr>
                    <th className="num">#</th>
                    <th className="name-col">Player</th>
                    <th>Team</th>
                    <th className="num">Q4 MIN</th>
                    <th>Game</th>
                  </tr>
                </thead>
                <tbody>
                  {c.leaders.map((r) => {
                    const sg = c.games.find((x) => x.id === r.game);
                    return (
                      <tr key={`${r.game}-${r.id}`} data-testid="dv-leader" data-player={r.id} data-game={r.game} data-rank={r.rank} data-q4={r.q4}>
                        <td className="num muted">{r.rank}</td>
                        <td className="ld-player">
                          <Headshot id={r.id} name={r.name} />
                          <PlayerLink id={r.id} team={r.team} season={season} className="ld-name">
                            {r.name}
                          </PlayerLink>
                        </td>
                        <td>
                          <TeamCellLogo tri={r.team} /> <TeamLink team={r.team} season={season}>{r.team}</TeamLink>
                        </td>
                        <td className="num">
                          <strong>{formatMin(r.q4)}</strong>
                        </td>
                        <td>
                          <a className="link" href={gameHref(r.game, r.team)} data-testid="dv-leader-game">
                            {sg ? `${sg.away} @ ${sg.home}` : r.game}
                          </a>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

function GameCard({ sg, on, noData, g, tagsOf, open }: { sg: SlateGame; /** RK-68 (private site): being played now: a click opens the live chart. */ on: boolean; /** RK-47: played, no data yet. */ noData: boolean; g: Game | undefined; tagsOf: (t: string, id: string) => ReturnType<typeof scheduleTags> extends Map<string, infer V> ? V | undefined : never; open: (id: string, t: string) => void }) {
  const e = sg.entry;
  const extra = e && e.periods > REG_PERIODS ? (e.periods === 5 ? 'OT' : `${e.periods - REG_PERIODS}OT`) : null;
  const side = (where: 'away' | 'home') => {
    const tri = sg[where];
    const teamId = e ? (where === 'home' ? e.hid : e.aid) : (TEAM_BY_TRI.get(tri)?.id ?? 0);
    const score = e ? (where === 'home' ? e.hs : e.as) : undefined;
    const won = e ? (where === 'home' ? e.hs > e.as : e.as > e.hs) : false;
    const s = g ? cardSide(g, tri) : null;
    const opens = sg.finished || on;
    const go = () => opens && open(sg.id, tri);
    return (
      <div
        className={`dv-side${opens ? ' clickable' : ''}`}
        data-testid="dv-side"
        data-team={tri}
        data-side={where}
        {...(opens
          ? {
              role: 'link',
              tabIndex: 0,
              title: `Open this game with ${tri} first`,
              onClick: go,
              onKeyDown: (ev: React.KeyboardEvent) => {
                if (ev.key === 'Enter') go();
              },
            }
          : {})}
      >
        <div className="dv-team-head">
          <TeamLogo teamId={teamId} tri={tri} />
          <TeamLink team={tri}>{tri}</TeamLink>
          <span className={`ha-tag ${where}`}>{where === 'home' ? 'HOME' : 'AWAY'}</span>
          {score !== undefined && (
            <span className={`dv-score${won ? ' won' : ''}`} data-testid="dv-score">
              {score}
            </span>
          )}
        </div>
        <div className="dv-chips">
          <ScheduleChips tags={tagsOf(tri, sg.id)} rest={false} />
        </div>
        {/* while the game file loads: five empty lines, so the card already has its height (no jump) */}
        {!s && sg.finished && (
          <ul className="dv-closers" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((i) => (
              <li key={i} className="fq-player dv-wait" />
            ))}
          </ul>
        )}
        {s && (
          <>
            <ul className="dv-closers" data-testid="dv-closers">
              {s.closers.map((p) => (
                <li key={p.id} className="fq-player" data-testid="dv-closer" data-player={p.id} data-full={p.fullQ4 ? '1' : '0'}>
                  <Headshot id={p.id} name={p.name} />
                  <PlayerLink id={p.id} team={tri} className="fq-name">
                    {p.name}
                  </PlayerLink>
                  {p.fullQ4 && (
                    <span className="fq-mark" title="Played the whole regulation 4th quarter (12:00)" data-testid="dv-fullq4">
                      Q4
                    </span>
                  )}
                </li>
              ))}
            </ul>
            {s.cd.length > 0 && (
              <div className="dv-cd" data-testid="dv-cd">
                {s.cd.map((p, i) => (
                  <span key={p.id} data-testid="dv-cd-player" data-player={p.id} title={p.detail}>
                    {i > 0 && ', '}
                    <PlayerLink id={p.id} team={tri}>
                      {p.name}
                    </PlayerLink>{' '}
                    <span className="dnp-tag cd">{p.tag}</span>
                  </span>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    );
  };
  return (
    <article className={`dv-game${sg.finished || noData || on ? '' : ' upcoming'}`} data-testid="dv-game" data-game={sg.id} data-finished={sg.finished ? '1' : '0'}>
      {/* RK-36: copy this game's card */}
      {sg.finished && e && (
        <CopyButton
          className="copy-corner"
          label="Copy this game's card as a picture"
          of=".dv-game"
          title={gameCopyTitle({ date: sg.date, periods: e.periods, away: { tri: sg.away, score: e.as }, home: { tri: sg.home, score: e.hs } })}
          day={sg.date}
          testId="copy-card"
        />
      )}
      <header>
        <span className="dv-tip" data-testid="dv-tip">
          {sg.finished ? (sg.tip ? tipLabel(sg.tip) : 'Final') : tipLabel(sg.tip)}
        </span>
        {on && <strong className="live-word" data-testid="dv-live"> · LIVE</strong>}
        {sg.finished && <span className="muted"> · Final{extra ? `/${extra}` : ''}</span>}
        {!sg.finished && !noData && sg.status === 'final' && <span className="muted"> · Final, rotation data not added yet</span>}
        {e?.flagged && (
          <span className="muted" title="This game has a data note (open it for details)">
            {' '}
            · ⚠
          </span>
        )}
        <BroadcastTags tv={sg.tv} cup={sg.cup} id={sg.id} label={sg.label} />
        {/* RK-41 (private site): a played game's box score */}
        {(sg.finished || sg.status === 'final') && <> <BoxScoreButton inList date={sg.date} away={sg.away} home={sg.home} /></>}
      </header>
      <div className="dv-sides">
        {side('away')}
        <span className="dv-at muted">@</span>
        {side('home')}
      </div>
      {noData && (
        <p className="dv-missing not-loaded" data-testid="dv-missing">
          {NOT_LOADED}
        </p>
      )}
      {sg.finished && !TIDY && <p className="muted dv-legend">{cardFive(!!extra)}</p>}
    </article>
  );
}
