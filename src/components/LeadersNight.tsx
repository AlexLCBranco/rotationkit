// RK-50 (private site only): Leaders on one night. One row per player per game of a day: that game's numbers for the
// part picked, and beside the ranked one his usual number of the season (domain/leaders.ts, nightLeaders).

import { HINTS } from '../app/hints.ts';
import { Fragment, useMemo, useState } from 'react';
import { loadIndex, loadQuarters, loadSchedule } from '../app/data.ts';
import { useAsync } from '../app/hooks.ts';
import { formatMin, shortDate, USG_TITLE } from '../app/labels.ts';
import { missingGames } from '../app/notLoaded.ts';
import { usePhone } from '../app/phone.ts';
import { format, type LeadersQuery, type Route } from '../app/route.ts';
import { inSet } from '../domain/gameSet.ts';
import { nightLeaders, USUAL_MIN_GAMES, type LeaderOpts, type NightRow, type QuartersFile } from '../domain/leaders.ts';
import { NOT_LOADED } from '../domain/notLoaded.ts';
import { slateDates } from '../domain/slate.ts';
import type { GameIndexEntry, ScheduleEntry } from '../domain/types.ts';
import { formatUsg } from '../domain/usage.ts';
import { stars } from '../app/watch.ts';
import { NoneOfMine } from './Mine.tsx';
import { Headshot, TeamCellLogo } from './Headshot.tsx';
import { HelpLink } from './HelpLink.tsx';
import { PlayerLink, TeamLink } from './Links.tsx';
import { TwoColumns } from './TwoColumns.tsx';

const TOP_ROWS = 25;
type Sort = LeaderOpts['sort'];

export interface Night {
  status: 'loading' | 'ok' | 'error';
  error?: string;
  /** Home's days: every day with games, played or to come. */
  dates: string[];
  date: string | null;
  /** The latest day with data: what "Last night" opens. */
  latest: string | null;
  index: Map<string, GameIndexEntry>;
  /** RK-47: the day's played games with no data yet. */
  missing: ScheduleEntry[];
  file: QuartersFile | null;
}

/** The night on screen; null when Leaders shows averages. */
export function useNight(season: string, on: boolean, asked: string | null): Night | null {
  const data = useAsync(async () => (on ? Promise.all([loadIndex(season), loadSchedule(season).catch(() => null), loadQuarters(season)]) : null), [season, on]);
  return useMemo(() => {
    if (!on) return null;
    const none = { dates: [], date: null, latest: null, index: new Map<string, GameIndexEntry>(), missing: [], file: null };
    if (data.status === 'error') return { ...none, status: 'error' as const, error: data.error };
    if (data.status !== 'ok' || !data.value) return { ...none, status: 'loading' as const };
    const [index, schedule, file] = data.value;
    const { dates, latestFinished } = slateDates(index, schedule);
    const latest = latestFinished ?? dates[dates.length - 1] ?? null;
    const date = asked && dates.includes(asked) ? asked : latest;
    const byId = new Map(index.map((e) => [e.id, e]));
    return { status: 'ok' as const, dates, date, latest, index: byId, missing: missingGames(schedule, new Set(byId.keys())).filter((e) => e.date === date), file };
  }, [on, data, asked]);
}

const STAT: Record<Sort, { head: string; tip?: string; show: (x: number | null) => string }> = {
  min: { head: 'MIN', show: (x) => formatMin(x ?? 0) },
  pts: { head: 'PTS', show: (x) => String(x ?? 0) },
  usg: { head: 'USG%', tip: USG_TITLE, show: formatUsg },
};
const usualText = (sort: Sort, x: number | null) => (x === null ? 'new' : sort === 'pts' ? x.toFixed(1) : STAT[sort].show(x));
const per12 = (r: NightRow) => (r.per12 === null ? '—' : r.per12.toFixed(1));

export function LeadersNight({ night, season, q, filters, onSort }: { night: Night | null; season: string; q: LeadersQuery; filters: Route['filters']; onSort: (s: Sort) => void }) {
  const [showAll, setShowAll] = useState(false);
  const phone = usePhone();
  const file = night?.file ?? null;
  const date = night?.date ?? null;
  const ids = stars.use();
  const only = q.mine ? ids : null;
  const rows = useMemo(() => {
    if (!file || !date) return [];
    const regular = { ...file, games: file.games.filter((g) => inSet(g[0], 'regular')) };
    return nightLeaders(file, regular, date, { part: q.part, ot: q.ot, team: q.only, sort: q.sort, noGarbage: q.noGarbage }, only);
  }, [file, date, q.part, q.ot, q.only, q.sort, q.noGarbage, only]);
  if (!night || night.status === 'loading') return <p className="muted">Loading…</p>;
  if (night.status === 'error') return <p className="error">Could not load: {night.error}</p>;

  const list = showAll ? rows : rows.slice(0, TOP_ROWS);
  const played = !!date && !!file?.games.some((g) => g[1] === date);
  /** His team's score first, as the line reads from his side: "@ WAS 112-104". */
  const gameLink = (r: NightRow) => {
    const e = night.index.get(r.game);
    const [own, other] = e ? (r.home ? [e.hs, e.as] : [e.as, e.hs]) : [];
    return (
      <a
        className="link"
        href={format({ view: 'game', game: r.game, team: r.team, season, filters, tab: q.part === 'q4' ? 'q4' : 'games' })}
        onClick={(ev) => ev.stopPropagation()}
        title={`${e ? `${r.team} ${own}, ${r.opp} ${other}. ` : ''}Open this game's rotation chart`}
        data-testid="night-game-link"
      >
        {r.home ? 'vs' : '@'} {r.opp}
        {e && ` ${own}-${other}`}
      </a>
    );
  };
  const props = { sort: q.sort, onSort, gameLink };
  return (
    <>
      <p className="muted ld-note" data-testid="leaders-note">
        {q.part === 'q4' ? '4th quarter' : 'Second half'}
        {q.ot ? ' + overtime' : ''}
        {date ? ` of the games on ${shortDate(date)}` : ''}, one line per player. {q.noGarbage ? 'Garbage time is left out.' : 'Garbage time is counted.'} USG% is for the whole game.
        <br />
        "Usually" = what he does per game in the {season} regular season, counted the same way. "new" = fewer than {USUAL_MIN_GAMES} games so far. <HelpLink section="lastnight" />
      </p>
      {night.missing.length > 0 && (
        <p className="not-loaded ln-missing" data-testid="night-missing">
          {NOT_LOADED}: {night.missing.map((e) => `${e.away} @ ${e.home}`).join(', ')}
        </p>
      )}
      {rows.length === 0 && played && q.mine && <NoneOfMine />}
      {rows.length === 0 && !(night.missing.length > 0 && !played) && !(played && q.mine) && (
        <p className="muted" data-testid="night-empty">
          {played ? 'This team did not play that day.' : 'No finished games.'}
        </p>
      )}
      {rows.length > 0 && (
        <div className="ln-board" data-testid="night-board">
          {phone ? <PhoneTable key={`${date}`} rows={list} {...props} /> : <TwoColumns rows={list} table={(part) => <NightTable rows={part} {...props} />} />}
          {rows.length > TOP_ROWS && (
            <button className="link ln-more" onClick={() => setShowAll(!showAll)} data-click={HINTS ? showAll ? `show only the top ${TOP_ROWS}` : 'show every player' : undefined} data-testid="night-show-all">
              {showAll ? `Show top ${TOP_ROWS}` : `Show all (${rows.length})`}
            </button>
          )}
        </div>
      )}
    </>
  );
}

interface TableProps {
  rows: NightRow[];
  sort: Sort;
  onSort: (s: Sort) => void;
  gameLink: (r: NightRow) => React.ReactNode;
}
const rowData = (r: NightRow) => ({ 'data-testid': 'night-row', 'data-player': r.id, 'data-game': r.game, 'data-rank': r.rank, 'data-min': r.min, 'data-pts': r.pts, 'data-usual': r.usual ?? 'new' });
const USUAL_TIP = 'What he does per game this season, for the number the list is ranked by';

function NightTable({ rows, sort, onSort, gameLink }: TableProps) {
  const usualHead = (
    <th className="ln-usual" title={USUAL_TIP}>
      Usually
    </th>
  );
  const head = (key: Sort) => (
    <Fragment key={key}>
      <th className={`num sortable${sort === key ? ' sorted' : ''}`} aria-sort={sort === key ? 'descending' : 'none'} title={STAT[key].tip}>
        <button className="link" onClick={() => onSort(key)}>
          {STAT[key].head}
        </button>
        {key === 'usg' && <HelpLink section="usg" />}
      </th>
      {sort === key && usualHead}
    </Fragment>
  );
  const cell = (r: NightRow, key: Sort) => (
    <Fragment key={key}>
      <td className="num">{sort === key ? <strong>{STAT[key].show(r[key])}</strong> : STAT[key].show(r[key])}</td>
      {sort === key && (
        <td className="ln-usual" data-testid="night-usual">
          {usualText(sort, r.usual)}
        </td>
      )}
    </Fragment>
  );
  return (
    <div className="table-wrap">
      <table className="tbl ln-table" data-testid="night-table">
        <thead>
          <tr>
            <th className="num">#</th>
            <th className="name-col">Player</th>
            <th>Team</th>
            <th>Game</th>
            {head('min')}
            {head('pts')}
            <th className="num" title="Points per 12 minutes played in this part of the game">
              PTS/12
            </th>
            {head('usg')}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={`${r.game}-${r.id}`} {...rowData(r)}>
              <td className="num muted">{r.rank}</td>
              <td className="ld-player">
                <Headshot id={r.id} name={r.name} />
                <PlayerLink id={r.id} team={r.team} className="ld-name">
                  {r.name}
                </PlayerLink>
              </td>
              <td>
                <TeamCellLogo tri={r.team} /> <TeamLink team={r.team}>{r.team}</TeamLink>
              </td>
              <td>{gameLink(r)}</td>
              {cell(r, 'min')}
              {cell(r, 'pts')}
              <td className="num muted">{per12(r)}</td>
              {cell(r, 'usg')}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Phone: player, game and the ranked number with "usually" under it; a tap on the row opens the other numbers. */
function PhoneTable({ rows, sort, gameLink }: TableProps) {
  const [open, setOpen] = useState<string | null>(null);
  const rest = (['min', 'pts', 'usg'] as const).filter((k) => k !== sort);
  return (
    <>
      <p className="muted ld-note">Tap a line for his other numbers.</p>
      <table className="tbl ln-table phone" data-testid="night-table">
        <thead>
          <tr>
            <th className="num">#</th>
            <th>Player</th>
            <th>Game</th>
            <th className="num">{STAT[sort].head}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const key = `${r.game}-${r.id}`;
            const on = open === key;
            return (
              <Fragment key={key}>
                <tr className="ln-row" {...rowData(r)} aria-expanded={on} onClick={() => setOpen(on ? null : key)} data-click={HINTS ? `${on ? 'hide' : 'show'} his other numbers` : undefined}>
                  <td className="num muted">{r.rank}</td>
                  <td>
                    <span className="ld-player">
                      <Headshot id={r.id} name={r.name} />
                      <span>
                        <PlayerLink id={r.id} team={r.team} className="ld-name">
                          {r.short}
                        </PlayerLink>
                        <span className="ln-under">
                          <TeamCellLogo tri={r.team} /> <TeamLink team={r.team}>{r.team}</TeamLink>
                        </span>
                      </span>
                    </span>
                  </td>
                  <td className="ln-game">{gameLink(r)}</td>
                  <td className="num">
                    <strong>{STAT[sort].show(r[sort])}</strong>
                    <span className="ln-under" data-testid="night-usual">
                      {r.usual === null ? 'new' : `usually ${usualText(sort, r.usual)}`}
                    </span>
                  </td>
                </tr>
                {on && (
                  <tr data-testid="night-extra">
                    <td />
                    <td colSpan={3}>
                      <span className="ln-extra">
                        {rest.map((k) => (
                          <span key={k}>
                            {STAT[k].head} <strong>{STAT[k].show(r[k])}</strong>
                          </span>
                        ))}
                        <span>
                          PTS/12 <strong>{per12(r)}</strong>
                        </span>
                      </span>
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </>
  );
}
