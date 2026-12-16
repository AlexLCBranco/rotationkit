// RK-42: the team page's right column on a wide screen: "Last game" card and one player's "Last 5 games".
// RK-44: "Next game" box on top (team page and player page).
// Layout rule and data: domain/sideColumn.ts. Bars: the player page's StintBars (RK-38's label rules).

import { dayLabel, formatMin, localDay, localTime, shortDate, longDate } from '../app/labels.ts';
import { format, type Route } from '../app/route.ts';
import { teamName } from '../app/teams.ts';
import type { Filters } from '../domain/patterns.ts';
import { lastGameCard, lastPlayedGames, SIDE } from '../domain/sideColumn.ts';
import { gameLength } from '../domain/time.ts';
import type { Game, ScheduleEntry, Stint } from '../domain/types.ts';
import { missedLastGame, MISSED_TITLE, nextGame } from '../domain/nextGame.ts';
import { easternToday } from '../domain/today.ts';
import { ScheduleChips } from './ScheduleChips.tsx';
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
    onClickCapture: (e: React.MouseEvent) => {
      if ((e.target as Element).closest('a')) return;
      e.preventDefault();
      e.stopPropagation();
      c.nav(gameRoute(id, c));
    },
  };
}

export function LastGameCard(c: Common) {
  const card = lastGameCard(c.games, c.team, c.season);
  if (!card) return null;
  const { game: g } = card;
  return (
    <section className="side-box last-game" data-testid="last-game" data-game={g.id} {...opener(g.id, c)}>
      <h3 className="side-head">Last game</h3>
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
      <p className="side-note">The latest game of the {c.season} season. The filters on the left do not change it.</p>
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
          </>
        )}
      </h3>
      {player === null ? (
        <p className="muted" data-testid="last-five-hint">
          Point at a player to see his last {SIDE.lastN} games.
        </p>
      ) : (
        <>
          <p className="side-note">{pinned ? 'Pinned. Click his row again, or press Esc, to let go.' : 'Click his row to keep him here.'}</p>
          {games.length === 0 && <p className="muted">He has not played a game for this team this season.</p>}
          {games.map((g) => {
            const p = g.players.find((x) => x.id === player && x.team === c.team)!;
            const home = g.home.tri === c.team;
            return (
              <div className="l5-row" key={g.id} data-testid="last-five-row" data-game={g.id} {...opener(g.id, c)}>
                <a className="plain-link l5-when" href={format(gameRoute(g.id, c))}>
                  {shortDate(g.date)} {home ? 'vs' : '@'} {home ? g.away.tri : g.home.tri}
                </a>
                <StintBars stints={p.stints.map(([a, b, pm]) => [a, b, pm] as Stint)} total={total} periods={g.periods} labels />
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
export function NextGameBox({ schedule, played, ...c }: Common & { schedule: ScheduleEntry[]; played: ReadonlySet<string> }) {
  const next = nextGame(schedule, c.team, played, easternToday());
  const last = missedLastGame(c.games, c.team, c.season);
  return (
    <section className="side-box next-game" data-testid="next-game" data-game={next?.id ?? ''}>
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
      {last && (
        <div className="ng-missed" data-testid="missed-last" data-game={last.game.id} title={MISSED_TITLE}>
          <p className="side-sub">
            Missed the last game{' '}
            <a href={format(gameRoute(last.game.id, c))} className="plain-link">
              ({shortDate(last.game.date)} {last.home ? 'vs' : '@'} {last.opp})
            </a>
            :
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
          <p className="side-note">{MISSED_TITLE}</p>
        </div>
      )}
    </section>
  );
}
