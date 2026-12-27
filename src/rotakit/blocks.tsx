// RK-49: what each widget shows once its data is there, in the whiteboard's own look: one title line, then the content at
// full width (styles: kit.css). The selection, the numbers and the bars are the site's; the page around them is not. No
// fetching here, so the tests can draw them from a fixture next to the page's own view of the same data.

import { useMemo, useState, type ReactNode } from 'react';
import { dnpLabel } from '../app/dnp.ts';
import { PAGE_LINK } from '../app/kit.ts';
import { describeSelection, formatMin, longDate, shortDate } from '../app/labels.ts';
import { DEFAULT_READOUT } from '../app/readoutSettings.ts';
import { format, type Route } from '../app/route.ts';
import { teamName } from '../app/teams.ts';
import { DEFAULT_FILTERS, quarterAverages, type Filters } from '../domain/patterns.ts';
import { NOT_LOADED } from '../domain/notLoaded.ts';
import { oneDecimal, STAT_TITLES } from '../domain/playerLine.ts';
import { seasonOf } from '../domain/season.ts';
import { periodEnd, REG_PERIODS } from '../domain/time.ts';
import type { Game, ScheduleEntry } from '../domain/types.ts';
import { AxisLabels } from '../components/Axis.tsx';
import { whyNoData } from '../components/DeepLink.tsx';
import { useUsual } from '../components/GameBody.tsx';
import { boardChartWidth, GameChart, type Cursor } from '../components/GameChart.tsx';
import { segmentsByTeam, useGameNames } from '../components/GamePanels.tsx';
import { TeamCellLogo } from '../components/Headshot.tsx';
import { LinkCtx, PlayerLink, TeamLink } from '../components/Links.tsx';
import { playerListRows, playerSelection, type ListRow, type PlayerData, type PlayerSelection } from '../components/PlayerGames.tsx';
import { NotInNumbers } from '../components/SelectionSummary.tsx';
import { boxesOf, PatternBoxes, PatternTds } from '../components/PatternBoxes.tsx';
import { SitHeads } from '../components/SitCells.tsx';
import { StintBars } from '../components/Stints.tsx';

export interface Who {
  season: string;
  team: string;
  filters: Filters;
}

const links = ({ season, team, filters }: Who) => ({ seasons: [season], season, filters, team });

/** A widget's one title line: who, the team, which games. */
function Title({ who, team, range, children }: { who: ReactNode; team?: string; range: ReactNode; children?: ReactNode }) {
  return (
    <h1 className="wb-title" data-testid="widget-title">
      <span className="wb-who" data-testid="widget-who">
        {who}
      </span>
      {team && (
        <span className="wb-team" data-testid="widget-team">
          <TeamCellLogo tri={team} decorative />
          <TeamLink team={team} title={teamName(team)}>
            {team}
          </TeamLink>
        </span>
      )}
      <span className="wb-range" data-testid="widget-range">
        {range}
      </span>
      {children}
    </h1>
  );
}

// ---- a player's bars ----

/** More games than this stand in columns side by side: a whole season in one column would be drawn too small to read. */
const COLUMN_ROWS = 28;
const COLUMN_PX = 680;
const COLUMN_GAP = 24;
const columnsOf = (rows: ListRow[]): ListRow[][] => {
  const n = Math.max(1, Math.ceil(rows.length / COLUMN_ROWS));
  const each = Math.ceil(rows.length / n);
  return Array.from({ length: n }, (_, i) => rows.slice(i * each, (i + 1) * each));
};
/** The width his bars are laid out at (without the widget's own edges). */
export const barsWidth = (c: PlayerSelection | null) => {
  const n = c ? columnsOf(playerListRows(c)).length : 1;
  return n * COLUMN_PX + (n - 1) * COLUMN_GAP;
};

export function PlayerBarsBlock({ c, player, ...who }: Who & { c: PlayerSelection; player: number }) {
  const rows = playerListRows(c);
  return (
    <LinkCtx.Provider value={links(who)}>
      <PlayerTitle c={c} player={player} {...who} />
      {rows.length === 0 && <p className="muted">He has no games in this selection.</p>}
      {c.avg && (
        <p className="wb-avg" data-testid="player-avg-top">
          <strong>
            Average · {c.avg.games} game{c.avg.games === 1 ? '' : 's'} played:
          </strong>{' '}
          {formatMin(c.avg.min)} min · {oneDecimal(c.avg.pts)} pts · {oneDecimal(c.avg.reb)} reb · {oneDecimal(c.avg.ast)} ast
          <NotInNumbers n={c.noData.length} />
        </p>
      )}
      {rows.length > 0 && (
        <div className="wb-columns">
          {columnsOf(rows).map((col, i) => (
            <div key={i} className="wb-grid" data-testid="player-grid">
              <span />
              <AxisLabels periods={c.periods} />
              {(['MIN', 'PTS', 'REB', 'AST'] as const).map((k) => (
                <span key={k} className="num wb-head" title={k === 'MIN' ? 'Minutes' : STAT_TITLES[k]}>
                  {k}
                </span>
              ))}
              {col.map((r) => (
                <BarsRow key={'noData' in r ? r.noData.id : 'out' in r ? r.out.game.id : r.gameId} r={r} c={c} {...who} />
              ))}
            </div>
          ))}
        </div>
      )}
    </LinkCtx.Provider>
  );
}

function PlayerTitle({ c, player, what = '', note, ...who }: Who & { c: PlayerSelection; player: number; what?: string; note?: ReactNode }) {
  return (
    <Title who={<PlayerLink id={player} team={who.team} season={who.season}>{c.fullName}</PlayerLink>} team={who.team} range={what + describeSelection(c.sel, c.names)}>
      {note}
    </Title>
  );
}

/** One game: day and opponent, the bars, MIN PTS REB AST. A click opens the game on the site, in a new tab. */
function BarsRow({ r, c, season, team, filters }: Who & { r: ListRow; c: PlayerSelection }) {
  if ('noData' in r) {
    const e = r.noData;
    return (
      <div className="row" data-testid="missing-row" data-id={e.id}>
        <span className="wb-game">
          {shortDate(e.date)} {e.home === team ? `vs ${e.away}` : `@ ${e.home}`}
        </span>
        <span className="wb-note not-loaded">{NOT_LOADED}</span>
      </div>
    );
  }
  const g = 'out' in r ? r.out.game : c.sel.games.find((x) => x.id === r.gameId)!;
  const home = g.home.tri === team;
  const to: Route = { view: 'game', game: g.id, team, season, filters };
  const played = !('out' in r) && r.played;
  const why = 'out' in r ? null : dnpLabel(r.reason, r.reasonDetail);
  return (
    <div className="row clickable" data-testid={'out' in r ? 'out-row' : 'game-row'} data-game={g.id} onClick={() => void window.open(format(to), '_blank', 'noopener')}>
      <span className="wb-game">
        <a className="link" {...PAGE_LINK} href={format(to)} onClick={(e) => e.stopPropagation()}>
          {shortDate(g.date)} {home ? 'vs' : '@'} {home ? g.away.tri : g.home.tri}
        </a>
        {'flagged' in r && r.flagged && (
          <span className="flag" title="This game has a data note" data-testid="flag">
            {' '}
            ⚠
          </span>
        )}
      </span>
      {!('out' in r) && r.played ? (
        <StintBars stints={r.stints} total={periodEnd(c.periods)} periods={c.periods} labels board pts={g.stintPts ? (r.ptsS ?? r.stints.map(() => 0)) : null} barPoints={DEFAULT_READOUT.barPoints} />
      ) : (
        <span className="wb-out" title={why?.detail || undefined}>
          Did not play · {'out' in r ? `out${r.out.estimated ? ' (estimated)' : ''}` : why!.tag}
        </span>
      )}
      <span className="num">{played ? formatMin(r.min) : '—'}</span>
      <span className="num" data-testid="pv-pts">{played ? r.pts : '—'}</span>
      <span className="num" data-testid="pv-reb">{played ? r.reb : '—'}</span>
      <span className="num" data-testid="pv-ast">{played ? r.ast : '—'}</span>
    </div>
  );
}

// ---- first changes ----

export function PlayerFirstChange({ c, player, ...who }: Who & { c: PlayerSelection; player: number }) {
  return (
    <LinkCtx.Provider value={links(who)}>
      <PlayerTitle c={c} player={player} {...who} what="First changes · " note={<NotInNumbers n={c.noData.length} />} />
      <PatternBoxes boxes={c.boxes} />
    </LinkCtx.Provider>
  );
}

/** A team's players, most minutes first: one line each, a quarter's changes side by side. */
export function TeamFirstChange({ data, ...who }: Who & { data: PlayerData }) {
  const { season, team, filters } = who;
  const c = useMemo(() => playerSelection(data, season, team, 0, filters), [data, season, team, JSON.stringify(filters)]); // eslint-disable-line react-hooks/exhaustive-deps
  const players = useMemo(() => quarterAverages(c.sel), [c]);
  const boxes = useMemo(() => boxesOf(c.sel, players), [c, players]);
  return (
    <LinkCtx.Provider value={links(who)}>
      <Title who={teamName(team)} team={team} range={`First changes · ${describeSelection(c.sel, c.names)}`}>
        <NotInNumbers n={c.noData.length} />
      </Title>
      {players.length === 0 ? (
        <p className="muted">No games in this selection.</p>
      ) : (
        <table className="wb-table" data-testid="first-change-table">
          <thead>
            <tr>
              <th>Player</th>
              <SitHeads />
            </tr>
          </thead>
          <tbody>
            {players.map((p) => (
              <tr key={p.id} data-testid="first-change-row" data-player={p.id}>
                <td className="wb-player">
                  <PlayerLink id={p.id} team={team} season={season}>
                    {p.name}
                  </PlayerLink>
                </td>
                <PatternTds boxes={boxes.get(p.id)!} />
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </LinkCtx.Provider>
  );
}

// ---- one game ----

/** The width a game's chart is laid out at (without the widget's own edges): all of it, overtimes too. */
export const gameWidth = (g: Game) => Math.max(860, Math.ceil(boardChartWidth(g)));

export function GameBlock({ g, team }: { g: Game; team: string | null }) {
  const [cursor, setCursor] = useState<Cursor | null>(null);
  const names = useGameNames(g);
  const segments = useMemo(() => segmentsByTeam(g), [g]);
  const usual = useUsual(g);
  const season = seasonOf(g.id);
  const first = team && (g.home.tri === team || g.away.tri === team) ? team : null;
  const ot = g.periods - REG_PERIODS;
  const side = (t: Game['home']) => (
    <>
      <TeamCellLogo tri={t.tri} decorative />{' '}
      <TeamLink team={t.tri} season={season} title={teamName(t.tri)}>
        {t.tri}
      </TeamLink>{' '}
      {t.score}
    </>
  );
  return (
    <LinkCtx.Provider value={links({ season, team: first ?? g.home.tri, filters: DEFAULT_FILTERS })}>
      <Title
        who={
          <>
            {side(g.away)} <span className="muted">@</span> {side(g.home)}
          </>
        }
        range={
          <>
            <a className="plain-link" href={format({ view: 'game', game: g.id, team: first, season, filters: DEFAULT_FILTERS })} {...PAGE_LINK} title="Open this game on Hoop Rotations" data-testid="game-link">
              {longDate(g.date)}
            </a>
            {ot > 0 ? ` · Final/${ot === 1 ? 'OT' : `${ot}OT`}` : ' · Final'}
          </>
        }
      >
        {g.quality && (
          <span className="flag" title="This game has a data note: the box score and the play-by-play do not agree. Open the game to read it." data-testid="flag">
            ⚠
          </span>
        )}
      </Title>
      <GameChart g={g} trouble cursor={cursor} setCursor={setCursor} names={names} segments={segments} readout={DEFAULT_READOUT} usual={usual} first={first} board />
    </LinkCtx.Provider>
  );
}

/** A game with no chart: which one it is, and why. */
export function NoGame({ id, entry }: { id: string; entry: ScheduleEntry | undefined }) {
  const name = (tri: string) => (tri ? teamName(tri) : 'TBD');
  return entry ? (
    <p data-testid="game-missing">
      {name(entry.away)} @ {name(entry.home)} · {longDate(entry.date)}
      <br />
      <span className="not-loaded">{whyNoData(entry)}</span>
    </p>
  ) : (
    <p className="muted" data-testid="game-missing">
      We have no game {id} in our data.
    </p>
  );
}
