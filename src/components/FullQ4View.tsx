// Full Q4 tab: who played the entire regulation 4th quarter, as a season leaderboard (count, games played, %).
// Everything from quarters.json (src/domain/fullQ4.ts). The by-date view moved to the Games tab's By day view.

import { HINTS } from '../app/hints.ts';
import { FULLQ4_NO_BLOWOUTS, fullQ4Note, TIDY } from '../app/explain.ts';
import { useMemo, useState } from 'react';
import { loadQuarters } from '../app/data.ts';
import { useAsync } from '../app/hooks.ts';
import { type FullQ4Query, type Nav, type Route } from '../app/route.ts';
import { leaderboard, seasonCounts, type FullQ4Threshold } from '../domain/fullQ4.ts';
import { NoBlowoutsToggle } from './DateBar.tsx';
import { PageRows, Row, SeasonChips, SetChips, Switch } from './PageRows.tsx';
import { inSet, SET_WORDS, type GameSet } from '../domain/gameSet.ts';
import { withSet } from '../domain/patterns.ts';
import { leadersHows, leadersHowRoute } from '../app/nav.ts';
import { Headshot, TeamCellLogo } from './Headshot.tsx';
import { PlayerLink, TeamLink } from './Links.tsx';
import { HelpLink } from './HelpLink.tsx';
import { IS_PRIVATE } from '../app/site.ts';
import { stars } from '../app/watch.ts';
import { MineSwitch, NoneOfMine } from './Mine.tsx';
import { useWide } from '../app/phone.ts';
import type { SeasonCount } from '../domain/fullQ4.ts';

interface Props {
  seasons: string[];
  season: string;
  team: string;
  route: Extract<Route, { view: 'fullq4' }>;
  nav: Nav;
}

const TOP_ROWS = 50;
const thLabel = (t: FullQ4Threshold) => (t === 'full' ? '12:00' : '11:00+');

export function FullQ4View({ seasons, season, route, nav }: Props) {
  const q = route.fullq4;
  const all = useAsync(() => loadQuarters(season), [season]);
  // RK-13: one set of games only (regular season unless the Postseason chip is on); the Cup final is in neither.
  const gset: GameSet = route.filters.set ?? 'regular';
  const data = useMemo(() => (all.status === 'ok' ? { status: 'ok' as const, value: { ...all.value, games: all.value.games.filter((g) => inSet(g[0], gset)) } } : all), [all, gset]);
  const set = (patch: Partial<FullQ4Query>, s?: string) => nav({ ...route, season: s ?? season, fullq4: { ...q, ...patch } });
  const [showAll, setShowAll] = useState(false);
  const wide = useWide();
  const opts = { threshold: q.threshold, noBlowouts: q.noBlowouts };

  const ids = stars.use();
  const c = useMemo(() => {
    if (data.status !== 'ok') return null;
    const board = leaderboard(seasonCounts(data.value, opts));
    return { board: q.mine ? board.filter((r) => ids.includes(r.id)) : board };
  }, [data, q.threshold, q.noBlowouts, q.mine, ids]); // eslint-disable-line react-hooks/exhaustive-deps

  const seg = <T extends string>(label: string, value: T, options: [T, string][], on: (v: T) => void) => (
    <div className="seg" role="group" aria-label={label}>
      {options.map(([v, l]) => (
        <button key={v} aria-pressed={value === v} onClick={() => on(v)}>
          {l}
        </button>
      ))}
    </div>
  );
  return (
    <div className="page wide">
      <PageRows
        line={
          <>
            <Row label="Season">
              <SeasonChips seasons={seasons} season={season} onChange={(s) => set({}, s)} />
              <SetChips season={season} value={gset} onChange={(s) => nav({ ...route, season, filters: withSet(route.filters, s) })} />
            </Row>
            <Row label="View">
              <Switch label="View" testId="how" idPrefix="how" value="fullq4" options={leadersHows()} onChange={(h) => nav(leadersHowRoute({ ...route, season }, h))} />
            </Row>
            {IS_PRIVATE && (
              <Row label="Players">
                <MineSwitch on={!!q.mine} onChange={(mine) => set({ mine })} />
              </Row>
            )}
          </>
        }
      />
      <div className="filters fq-filters">
        {seg('Minutes in the 4th', q.threshold, [['full', '12:00 exact'], ['11', '11:00+']], (v) => set({ threshold: v }))}
        <NoBlowoutsToggle checked={q.noBlowouts} onChange={(b) => set({ noBlowouts: b })} />
      </div>
      {!TIDY && <p className="muted ld-note" data-testid="fq-note">
        {fullQ4Note(q.threshold === 'full')} <span data-testid="fq-set">Counts {SET_WORDS[gset]} games only.</span>
        {q.noBlowouts ? ` ${FULLQ4_NO_BLOWOUTS}` : ''}{' '}
        <HelpLink section="fullq4" />
      </p>}
      {data.status === 'loading' && <p className="muted">Loading…</p>}
      {data.status === 'error' && <p className="error">Could not load: {data.error}</p>}
      {c && (
        <div className="fq-layout">
          <section className="fq-board" aria-label="Season leaderboard">
            <h2>
              Season leaderboard <span className="muted">· {season}{TIDY && <span data-testid="fq-set"> · {SET_WORDS[gset]}</span>} · {thLabel(q.threshold)}</span>
              {TIDY && <HelpLink section="fullq4" says={[fullQ4Note(q.threshold === 'full'), ...(q.noBlowouts ? [FULLQ4_NO_BLOWOUTS] : [])].join('\n')} />}
            </h2>
            {q.mine && !c.board.length && <NoneOfMine />}
            {(() => {
              if (q.mine && !c.board.length) return null;
              // RK-32: at 1280 px and wider the leaderboard flows into two columns side by side (ranks continue in the second).
              const shown = showAll ? c.board : c.board.slice(0, TOP_ROWS);
              const half = Math.ceil(shown.length / 2);
              const cols = wide && shown.length > 1 ? [shown.slice(0, half), shown.slice(half)] : [shown];
              return (
                <div className={`fq-cols${cols.length > 1 ? ' two' : ''}`} data-testid="fq-cols" data-cols={cols.length}>
                  {cols.map((rows, ci) => (
                    <BoardTable key={ci} rows={rows} first={ci === 0 ? 1 : half + 1} />
                  ))}
                </div>
              );
            })()}
            {c.board.length > TOP_ROWS && (
              <button className="link" onClick={() => setShowAll(!showAll)} data-click={HINTS ? showAll ? 'show fewer players' : 'show every player' : undefined} data-testid="fq-show-all">
                {showAll ? `Show top ${TOP_ROWS}` : `Show all ${c.board.length} players`}
              </button>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

/** One leaderboard table; `first` = the rank of its first row (the second column continues the first). */
function BoardTable({ rows, first }: { rows: SeasonCount[]; first: number }) {
  return (
    <div className="table-wrap">
      <table className="tbl" data-testid="fq-table">
        <thead>
          <tr>
            <th className="num">#</th>
            <th className="name-col">Player</th>
            <th>Team</th>
            <th className="num" title="Full 4th quarters">
              Full Q4
            </th>
            <th className="num" title="Games he played">
              GP
            </th>
            <th className="num">%</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, k) => (
            <tr key={r.id} data-testid="fq-row" data-player={r.id} data-full={r.full} data-gp={r.gp} data-rank={first + k}>
              <td className="num muted">{first + k}</td>
              <td className="ld-player">
                <Headshot id={r.id} name={r.name} />
                <PlayerLink id={r.id} team={r.team} className="ld-name">
                  {r.name}
                </PlayerLink>
              </td>
              <td>
                <TeamCellLogo tri={r.team} /> <TeamLink team={r.team}>{r.team}</TeamLink>
              </td>
              <td className="num">
                <strong>{r.full}</strong>
              </td>
              <td className="num">{r.gp}</td>
              <td className="num">{Math.round(r.pct * 100)}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
