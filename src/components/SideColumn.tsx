// RK-42: the team page's right column on a wide screen: "Last game" card and one player's "Last 5 games".
// RK-44: "Next game" box on top (team page and player page). RK-43: the player page's game table under it.
// Layout rule and data: domain/sideColumn.ts. Bars: the player page's StintBars (RK-38's label rules).

import { HINTS, OPEN_CHART } from '../app/hints.ts';
import { KEEP_ROW, lastGameNote, LET_GO, TIDY } from '../app/explain.ts';
import { TipQ } from './HelpLink.tsx';
import { dayLabel, formatMin, localDay, localTime, shortDate, longDate } from '../app/labels.ts';
import { format, type Route } from '../app/route.ts';
import { teamName } from '../app/teams.ts';
import type { Filters } from '../domain/patterns.ts';
import { lastGameCard, lastPlayedGames, SIDE } from '../domain/sideColumn.ts';
import { gameLength } from '../domain/time.ts';
import type { Game, ScheduleEntry, Stint } from '../domain/types.ts';
import { missedLastGame, MISSED_TITLE, nextGame } from '../domain/nextGame.ts';
import { newerThanLast, NOT_LOADED } from '../domain/notLoaded.ts';
import { easternToday } from '../domain/today.ts';
import { ScheduleChips } from './ScheduleChips.tsx';
import { oneDecimal, STAT_TITLES, type LogRow, type PlayerAverages } from '../domain/playerLine.ts';
import { PlayerLink, TeamLink } from './Links.tsx';
import { StintBars } from './Stints.tsx';

interface Common {
  games: Game[];
  team: string;
  season: string;
  filters: Filters;
  nav: (r: Route) => void;
}

const gameRoute = (id: string, c: Common): Route => ({ view: 'game', game: id, team: c.team, season: c.season, filters: c.filters });

/** A box that opens a game on click (names and links inside keep their own click). */
function opener(id: string, c: Common) {
  return {
    ...(HINTS ? { 'data-click': OPEN_CHART } : {}),
    onClickCapture: (e: React.MouseEvent) => {
      if ((e.target as Element).closest('a')) return;
      e.preventDefault();
      e.stopPropagation();
      c.nav(gameRoute(id, c));
    },
  };
}

/** RK-47: "Dec 16 vs CLE" of a played game with no data yet. */
const missingWhen = (e: ScheduleEntry, team: string) => `${shortDate(e.date)} ${e.home === team ? 'vs' : '@'} ${e.home === team ? e.away : e.home}`;

export function LastGameCard({ missing = [], ...c }: Common & { missing?: ScheduleEntry[] }) {
  const card = lastGameCard(c.games, c.team, c.season);
  if (!card) return null;
  const { game: g } = card;
  const newer = newerThanLast(missing, g);
  return (
    <section className="side-box last-game" data-testid="last-game" data-game={g.id} {...opener(g.id, c)}>
      {newer && (
        <p className="lg-newer" data-testid="last-game-missing" data-game={newer.id}>
          {missingWhen(newer, c.team)} · <span className="not-loaded">{NOT_LOADED}</span>
        </p>
      )}
      <h3 className="side-head">{newer ? 'The game before it' : 'Last game'}{TIDY && <TipQ text={lastGameNote(c.season, !!newer)} testId="last-game-note" />}</h3>
      <p className="lg-line">
        <a href={format(gameRoute(g.id, c))} className="plain-link lg-date">
          {longDate(g.date)}
        </a>{' '}
        · {card.home ? 'home' : 'away'}, {card.home ? 'vs' : '@'}{' '}
        <TeamLink team={card.opp} season={c.season}>
          {teamName(card.opp)}
        </TeamLink>
      </p>
      <p className="lg-score" data-testid="last-game-score">
        <span className={`wl ${card.won ? 'w' : 'l'}`}>{card.won ? 'W' : 'L'}</span> {card.own}–{card.their}
      </p>
      <p className="side-sub">On the court at the end of the 4th quarter:</p>
      <ul className="lg-list" data-testid="last-game-closers">
        {card.closers.map((p) => (
          <li key={p.id}>
            <PlayerLink id={p.id} team={c.team} season={c.season}>
              {p.name}
            </PlayerLink>
          </li>
        ))}
      </ul>
      <p className="side-sub">Did not play:</p>
      {card.notPlayed.length ? (
        <ul className="lg-list" data-testid="last-game-out">
          {card.notPlayed.map((p) => (
            <li key={p.id}>
              <PlayerLink id={p.id} team={c.team} season={c.season}>
                {p.name}
              </PlayerLink>{' '}
              <span className="muted">
                · {p.tag}
                {p.detail ? `: ${p.detail}` : ''}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted lg-none">Everyone played.</p>
      )}
      {!TIDY && <p className="side-note">{lastGameNote(c.season, !!newer)}</p>}
    </section>
  );
}

export function LastFiveGames({ player, name, pinned, ...c }: Common & { player: number | null; name: string | null; pinned: boolean }) {
  const games = player === null ? [] : lastPlayedGames(c.games, c.team, c.season, player);
  const total = gameLength(Math.max(4, ...games.map((g) => g.periods)));
  return (
    <section className="side-box last-five" data-testid="last-five" data-player={player ?? ''} data-pinned={pinned}>
      <h3 className="side-head">
        Last {SIDE.lastN} games
        {player !== null && name && (
          <>
            {': '}
            <PlayerLink id={player} team={c.team} season={c.season}>
              {name}
            </PlayerLink>
            {TIDY && (
              <>
                {pinned && <span className="muted"> · pinned</span>}
                <TipQ text={pinned ? LET_GO : KEEP_ROW} testId="last-five-note" />
              </>
            )}
          </>
        )}
      </h3>
      {player === null ? (
        <p className="muted" data-testid="last-five-hint">
          Point at a player to see his last {SIDE.lastN} games.
        </p>
      ) : (
        <>
          {!TIDY && <p className="side-note">{pinned ? `Pinned. ${LET_GO}` : KEEP_ROW}</p>}
          {games.length === 0 && <p className="muted">He has not played a game for this team this season.</p>}
          {games.map((g) => {
            const p = g.players.find((x) => x.id === player && x.team === c.team)!;
            const home = g.home.tri === c.team;
            return (
              <div className="l5-row" key={g.id} data-testid="last-five-row" data-game={g.id} {...opener(g.id, c)}>
                <a className="plain-link l5-when" href={format(gameRoute(g.id, c))}>
                  {shortDate(g.date)} {home ? 'vs' : '@'} {home ? g.away.tri : g.home.tri}
                </a>
                <StintBars stints={p.stints.map(([a, b, pm]) => [a, b, pm] as Stint)} total={total} periods={g.periods} labels opens />
                <span className="l5-min">{formatMin(p.stints.reduce((x, [s, e]) => x + e - s, 0))}</span>
              </div>
            );
          })}
        </>
      )}
    </section>
  );
}

/**
 * RK-44: "Next game" (from the schedule) and who missed the team's last game (its box score). Top of the right column
 * on the team page and the player page.
 */
export function NextGameBox({ schedule, played, missing = [], ...c }: Common & { schedule: ScheduleEntry[]; played: ReadonlySet<string>; /** RK-47: the team's played games with no data yet: never "next", and the newest one is the last game. */ missing?: ScheduleEntry[] }) {
  const next = nextGame(schedule, c.team, missing.length ? new Set([...played, ...missing.map((e) => e.id)]) : played, easternToday());
  const last = missedLastGame(c.games, c.team, c.season);
  const newer = newerThanLast(missing, last?.game ?? null);
  return (
    <section className="side-box next-game" data-testid="next-game" data-game={next?.id ?? ''}>
      <div>
      <h3 className="side-head">Next game</h3>
      {next ? (
        <>
          <p className="ng-when" data-testid="next-game-when">
            {next.tip ? (
              <>
                {localDay(next.tip)} · {localTime(next.tip)} <span className="muted">(your time)</span>
              </>
            ) : (
              <>
                {dayLabel(next.date)} · <span className="muted">time not set yet</span>
              </>
            )}
            {next.live && <span className="ng-live"> · playing now</span>}
          </p>
          <p className="ng-opp" data-testid="next-game-opp" data-opp={next.opp}>
            {next.home ? 'Home, vs ' : 'Away, @ '}
            {next.opp ? (
              <TeamLink team={next.opp} season={c.season}>
                {teamName(next.opp)}
              </TeamLink>
            ) : (
              <span className="muted">opponent not decided yet</span>
            )}{' '}
            <ScheduleChips tags={next.tags} stretch={false} rest={false} />
          </p>
        </>
      ) : (
        <p className="muted" data-testid="next-game-none">
          No next game in the schedule yet.
        </p>
      )}
      </div>
      {newer && (
        <div className="ng-missed" data-testid="missed-last" data-game={newer.id}>
          <p className="side-sub">Missed the last game ({missingWhen(newer, c.team)}):</p>
          <p className="lg-none not-loaded" data-testid="missed-last-missing">
            {NOT_LOADED}
          </p>
        </div>
      )}
      {!newer && last && (
        <div className="ng-missed" data-testid="missed-last" data-game={last.game.id} title={MISSED_TITLE}>
          <p className="side-sub">
            Missed the last game{' '}
            <a href={format(gameRoute(last.game.id, c))} className="plain-link">
              ({shortDate(last.game.date)} {last.home ? 'vs' : '@'} {last.opp})
            </a>
            :{TIDY && <TipQ text={MISSED_TITLE} testId="missed-note" />}
          </p>
          {last.out.length ? (
            <ul className="lg-list" data-testid="missed-last-list">
              {last.out.map((p) => (
                <li key={p.id} data-player={p.id}>
                  <PlayerLink id={p.id} team={c.team} season={c.season}>
                    {p.name}
                  </PlayerLink>{' '}
                  <span className="muted">
                    · {p.tag}
                    {p.detail ? `: ${p.detail}` : ''}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted lg-none">Everyone played.</p>
          )}
          {!TIDY && <p className="side-note">{MISSED_TITLE}</p>}
        </div>
      )}
    </section>
  );
}

/**
 * RK-43: the player page's game table (right column, under "Next game"): one row per game of the selection, newest
 * first; a game he missed is a grey row with the reason; his averages (RK-39) are the last row. Scrolls in its own box.
 */
export function PlayerGameTable({ rows, avg, team, season, filters }: { rows: LogRow[]; avg: PlayerAverages | null; team: string; season: string; filters: Common['filters'] }) {
  const href = (id: string) => format({ view: 'game', game: id, team, season, filters });
  return (
    <section className="side-box pgt" data-testid="player-table">
      <h3 className="side-head">His games</h3>
      <div className="pgt-scroll">
        <table className="pgt-tbl">
          <thead>
            <tr>
              <th title="Date of the game. Click it to open the game">Date</th>
              <th title="The other team. vs = at home, @ = away">Opp</th>
              <th title="W = his team won, L = his team lost">W/L</th>
              <th className="num" title="Minutes he played">MIN</th>
              {(['PTS', 'REB', 'AST'] as const).map((k) => (
                <th key={k} className="num" title={STAT_TITLES[k]}>
                  {k}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.game.id} className={r.kind === 'missed' ? 'pgt-missed' : undefined} data-testid="player-table-row" data-game={r.game.id} data-kind={r.kind}>
                <td>
                  <a className="plain-link" href={href(r.game.id)}>
                    {shortDate(r.game.date)}
                  </a>
                </td>
                <td>
                  {r.home ? 'vs' : '@'}{' '}
                  <TeamLink team={r.opp} season={season}>
                    {r.opp}
                  </TeamLink>
                </td>
                <td className={`wl ${r.won ? 'w' : 'l'}`}>{r.won ? 'W' : 'L'}</td>
                {r.kind === 'played' ? (
                  <>
                    <td className="num">{formatMin(r.min)}</td>
                    <td className="num" data-testid="player-table-pts">
                      {r.pts}
                    </td>
                    <td className="num">{r.reb}</td>
                    <td className="num">{r.ast}</td>
                  </>
                ) : (
                  <td colSpan={4} className="pgt-reason" data-testid="player-table-reason">
                    {r.reason}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
          {avg && (
            <tfoot>
              <tr data-testid="player-table-avg">
                <td colSpan={3}>
                  Average · {avg.games} game{avg.games === 1 ? '' : 's'} played
                </td>
                <td className="num">{formatMin(avg.min)}</td>
                <td className="num">{oneDecimal(avg.pts)}</td>
                <td className="num">{oneDecimal(avg.reb)}</td>
                <td className="num">{oneDecimal(avg.ast)}</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
      <p className="side-note">The games picked by the filters on the left, newest first. Grey rows: games he did not play.</p>
    </section>
  );
}
