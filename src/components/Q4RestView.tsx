// RK-34 "4th quarter: rest and return": the main players who start the 4th quarter, sit in the middle of it and
// come back to finish it, in close games. Rules: src/domain/restReturn.ts. One row per player-team; the picked row's
// games sit beside the table at 1280 px and wider, under it on smaller screens; each opens that game's 4th quarter.

import { HINTS } from '../app/hints.ts';
import { MAIN_PLAYERS, REST_CLOCKS, REST_GAMES, REST_RULE, TIDY } from '../app/explain.ts';
import { TipQ } from './HelpLink.tsx';
import { useMemo } from 'react';
import { loadRestReturn } from '../app/data.ts';
import { useAsync } from '../app/hooks.ts';
import { format, type Nav, type Q4RestQuery, type Route } from '../app/route.ts';
import { RR, rrRows, sortRows, type RRRow, type RRSort } from '../domain/restReturn.ts';
import { SET_WORDS, type GameSet } from '../domain/gameSet.ts';
import { withSet } from '../domain/patterns.ts';
import { formatClock } from '../domain/time.ts';
import { shortDate } from '../app/labels.ts';
import { leadersHows, leadersHowRoute } from '../app/nav.ts';
import { IS_PRIVATE } from '../app/site.ts';
import { stars } from '../app/watch.ts';
import { MineSwitch, NoneOfMine } from './Mine.tsx';
import { usePhone, useWide } from '../app/phone.ts';
import { PageRows, Row, SeasonChips, SetChips, Switch } from './PageRows.tsx';
import { BoxScoreButton } from './GameLinks.tsx';
import { TeamPicker } from './TeamPicker.tsx';
import { Headshot, TeamCellLogo } from './Headshot.tsx';
import { PlayerLink, TeamLink } from './Links.tsx';

interface Props {
  seasons: string[];
  season: string;
  route: Extract<Route, { view: 'q4rest' }>;
  nav: Nav;
}

const rowKey = (r: RRRow) => `${r.team}-${r.id}`;
const mins = (sec: number) => formatClock(sec);

/** RK-56: "Click: sort by …". */
const SORTS: Record<RRSort, string> = { hits: 'the number of games', name: 'name', team: 'team', sit: 'when he sits down', back: 'when he comes back', rest: 'the length of the rest' };

export function Q4RestView({ seasons, season, route, nav }: Props) {
  const q = route.q4rest;
  const file = useAsync(() => loadRestReturn(season), [season]);
  const gset: GameSet = route.filters.set ?? 'regular';
  const wide = useWide();
  // Phone: the team goes under the name (no Team column), so the table fits the screen.
  const phone = usePhone();
  const set = (patch: Partial<Q4RestQuery>, s?: string) => nav({ ...route, season: s ?? season, q4rest: { ...q, ...patch } });

  const ids = stars.use();
  const rows = useMemo(
    () => (file.status === 'ok' ? sortRows(rrRows(file.value, { set: gset, team: q.only, all: q.all }).filter((r) => !q.mine || ids.includes(r.id)), q.sort, q.flip) : null),
    [file, gset, q.only, q.all, q.sort, q.flip, q.mine, ids],
  );
  const picked = rows?.find((r) => rowKey(r) === q.pick) ?? rows?.[0] ?? null;
  const example = rows?.length ? sortRows(rows, 'hits', false)[0]! : null;

  const head = (by: RRSort, label: string, title: string, num = true) => {
    const on = q.sort === by;
    // A→Z is the usual order for names and teams; the others start with the biggest number (sortRows).
    const up = (by === 'name' || by === 'team') !== q.flip;
    return (
      <th className={`${num ? 'num ' : ''}sortable`} title={title} aria-sort={on ? (up ? 'ascending' : 'descending') : 'none'}>
        <button data-testid={`rr-sort-${by}`} onClick={() => set({ sort: by, flip: on ? !q.flip : false })} data-click={HINTS ? on ? 'turn the order around' : `sort by ${SORTS[by]}` : undefined}>
          {label}
        </button>
      </th>
    );
  };

  const exampleWords =
    example &&
    `Example: ${example.name} did it in ${example.hits} of his ${example.close} close games; he usually sat down with ${mins(example.sit)} left and came back with ${mins(example.back)} left.`;

  return (
    <div className="page wide">
      <PageRows
        line={
          <>
            <Row label="Season">
              <SeasonChips seasons={seasons} season={season} onChange={(s) => set({ pick: null }, s)} />
              <SetChips season={season} value={gset} onChange={(s) => nav({ ...route, season, filters: withSet(route.filters, s), q4rest: { ...q, pick: null } })} />
            </Row>
            <Row label="View">
              <Switch label="View" testId="how" idPrefix="how" value="q4rest" options={leadersHows()} onChange={(h) => nav(leadersHowRoute({ ...route, season }, h))} />
            </Row>
            <Row label="Team">
              <TeamPicker team={q.only} onChange={(t) => set({ only: t || null, pick: null })} label="Only this team" testId="rr-team" none={['All teams', "Every team's players"]} />
              {IS_PRIVATE && <MineSwitch on={!!q.mine} onChange={(mine) => set({ mine, pick: null })} />}
            </Row>
          </>
        }
      />
      <div className="filters rr-filters">
        <div className="seg" role="group" aria-label="Players">
          <button aria-pressed={!q.all} data-testid="rr-main" onClick={() => set({ all: false, pick: null })} title={`Each team's ${RR.topPerTeam} players with the most minutes per game`}>
            Main players
          </button>
          <button aria-pressed={q.all} data-testid="rr-all" onClick={() => set({ all: true, pick: null })} title="Every player">
            Everyone
          </button>
        </div>
        {TIDY && (
          <span className="muted rr-set" data-testid="rr-note">
            {SET_WORDS[gset]} games only
            <TipQ text={[REST_RULE, ...(q.all ? [] : [MAIN_PLAYERS]), REST_CLOCKS, ...(exampleWords ? [exampleWords] : [])].join('\n')} testId="rr-rule" />
          </span>
        )}
      </div>
      {!TIDY && (
        <>
          <p className="muted ld-note" data-testid="rr-rule">
            {REST_RULE}
          </p>
          <p className="muted ld-note" data-testid="rr-note">
            {q.all ? 'Every player' : MAIN_PLAYERS} · {SET_WORDS[gset]} games only · {REST_CLOCKS}
            {exampleWords && ` ${exampleWords}`}
          </p>
        </>
      )}
      {file.status === 'loading' && <p className="muted">Loading…</p>}
      {file.status === 'error' && <p className="error">Could not load: {file.error}</p>}
      {rows && rows.length === 0 && q.mine && <NoneOfMine />}
      {rows && rows.length === 0 && !q.mine && (
        <p className="muted" data-testid="rr-empty">
          Nobody did this yet{q.only ? ` for this team` : ''} in {season} ({SET_WORDS[gset]}).
        </p>
      )}
      {rows && rows.length > 0 && (
        <div className={`rr-layout${wide ? ' wide' : ''}`} data-testid="rr-layout">
          <section className="rr-board" aria-label="Players">
            <div className="table-wrap">
              <table className="tbl rr-table" data-testid="rr-table">
                <thead>
                  <tr>
                    {head('name', 'Player', 'Sort by name', false)}
                    {!phone && head('team', 'Team', 'Sort by team', false)}
                    {head('hits', 'Games', 'Games it happened in, out of the close games he played')}
                    {head('sit', phone ? 'Sits' : 'Sits at', 'The usual clock when he sits down')}
                    {head('back', phone ? 'Back' : 'Back at', 'The usual clock when he comes back')}
                    {head('rest', 'Rest', 'The usual length of the rest')}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => {
                    const on = picked === r;
                    return (
                      <tr
                        key={rowKey(r)}
                        className={`rr-row${on ? ' on' : ''}`}
                        data-testid="rr-row"
                        data-player={r.id}
                        data-team={r.team}
                        data-hits={r.hits}
                        data-close={r.close}
                        aria-selected={on}
                        data-click={HINTS ? on ? '' : 'show his games' : undefined}
                        onClick={() => set({ pick: rowKey(r) })}
                      >
                        <td className="ld-player">
                          <Headshot id={r.id} name={r.name} />
                          <span>
                            <PlayerLink id={r.id} team={r.team} className="ld-name">
                              {phone ? r.short : r.name}
                            </PlayerLink>
                            {phone && (
                              <span className="rr-team-under">
                                <TeamCellLogo tri={r.team} /> <TeamLink team={r.team}>{r.team}</TeamLink>
                              </span>
                            )}
                          </span>
                        </td>
                        {!phone && (
                          <td>
                            <TeamCellLogo tri={r.team} /> <TeamLink team={r.team}>{r.team}</TeamLink>
                          </td>
                        )}
                        <td className="num">
                          <button className="link rr-count" data-testid="rr-count" onClick={(e) => (e.stopPropagation(), set({ pick: rowKey(r) }))} title="Show these games">
                            <strong>{r.hits}</strong> of {r.close}
                          </button>
                        </td>
                        <td className="num">{mins(r.sit)}</td>
                        <td className="num">{mins(r.back)}</td>
                        <td className="num">{mins(r.rest)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
          {picked && <PlayerGames row={picked} season={season} filters={route.filters} />}
        </div>
      )}
    </div>
  );
}

/** The picked row's games, newest first; each opens that game's 4th quarter. */
function PlayerGames({ row, season, filters }: { row: RRRow; season: string; filters: Route['filters'] }) {
  return (
    <section className="rr-games" data-testid="rr-games" data-player={row.id} data-team={row.team} aria-label={`${row.name}'s games`}>
      <h3>
        {row.name} · {row.team} <span className="muted">· {row.hits} game{row.hits === 1 ? '' : 's'}{!TIDY && `, ${REST_GAMES}`}</span>
        {TIDY && <TipQ text={REST_GAMES} testId="rr-games-note" />}
      </h3>
      <table className="tbl">
        <thead>
          <tr>
            <th>Date</th>
            <th>Opponent</th>
            <th className="num">Sat</th>
            <th className="num">Back</th>
            <th className="num">Rest</th>
          </tr>
        </thead>
        <tbody>
          {row.games.map((g) => {
            const href = format({ view: 'game', game: g.game, team: row.team, season, filters, tab: 'q4' });
            return (
              <tr key={g.game} data-testid="rr-game" data-game={g.game}>
                <td>
                  <a className="link" href={href} data-testid="rr-game-link">
                    {shortDate(g.date)}
                  </a>
                </td>
                <td>
                  {g.home ? 'vs' : '@'} <TeamLink team={g.opp}>{g.opp}</TeamLink>{' '}
                  <BoxScoreButton inList date={g.date} away={g.home ? g.opp : row.team} home={g.home ? row.team : g.opp} />
                </td>
                <td className="num">{mins(g.sit)}</td>
                <td className="num">{mins(g.back)}</td>
                <td className="num">{mins(g.rest)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
