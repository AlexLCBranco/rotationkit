// RK-58 (private site): "My players" on Home, over the day's games: one line per starred player with his last game.

import { useMemo } from 'react';
import { loadIndex, loadLastGames, loadPlayers, loadSchedule } from '../app/data.ts';
import { useAsync } from '../app/hooks.ts';
import { formatMin, shortDate } from '../app/labels.ts';
import { missingGames } from '../app/notLoaded.ts';
import { stars } from '../app/watch.ts';
import { myLines, q4Words, type LastGame } from '../domain/lastGames.ts';
import { NOT_LOADED } from '../domain/notLoaded.ts';
import type { ScheduleEntry } from '../domain/types.ts';
import { Headshot, TeamCellLogo } from './Headshot.tsx';
import { PlayerLink } from './Links.tsx';
import { Star } from './Mine.tsx';
import { NoteDot } from './Notes.tsx';

export function MyPlayers({ seasons }: { seasons: string[] }) {
  const ids = stars.use();
  return (
    <section className="mine" data-testid="my-players" aria-label="My players">
      <h2 className="home-games-title">My players</h2>
      {ids.length ? (
        <List ids={ids} seasons={seasons} />
      ) : (
        <p className="muted mine-none" data-testid="my-players-none">
          Click the ☆ next to a player’s name on his page, and his last game shows here.
        </p>
      )}
    </section>
  );
}

function List({ ids, seasons }: { ids: number[]; seasons: string[] }) {
  // always the newest season, whichever day or season the page shows
  const season = seasons.at(-1)!;
  const data = useAsync(async () => {
    const [last, index, schedule, ...names] = await Promise.all([loadLastGames(season), loadIndex(season), loadSchedule(season).catch(() => null), ...seasons.map(loadPlayers)] as const);
    return { last, missing: missingGames(schedule, new Set(index.map((e) => e.id))), names: new Map(names.flat().map(([id, name, teams]) => [id, { name, team: teams.at(-1)! }])) };
  }, [season]);
  const v = data.status === 'ok' ? data.value : null;
  const c = useMemo(() => v && myLines(v.last, ids), [v, ids]);
  if (data.status === 'error') return <p className="error">Could not load your players: {data.error}</p>;
  if (!v || !c) return <ul className="mine-list" aria-hidden="true">{ids.map((id) => <li key={id} className="mine-row mine-wait" />)}</ul>;
  return (
    <ul className="mine-list">
      {c.lines.map((x) => (
        <Line key={x.id} x={x} season={season} newer={v.missing.filter((e) => (e.home === x.team || e.away === x.team) && e.date >= x.date).at(-1)} />
      ))}
      {c.none.map((id) => {
        const p = v.names.get(id);
        return (
          <li key={id} className="mine-row" data-testid="my-player" data-player={id}>
            <Star id={id} name={p?.name ?? 'him'} />
            {p ? (
              <PlayerLink id={id} team={p.team} season={season} className="mine-link">
                <Headshot id={id} name={p.name} />
                <span className="mine-name">{p.name}<NoteDot id={id} /></span>
                <span className="muted mine-when">No game in {season} yet</span>
              </PlayerLink>
            ) : (
              <span className="muted">No game in {season} yet</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

const LEN = 720;

function Line({ x, season, newer }: { x: LastGame; season: string; newer: ScheduleEntry | undefined }) {
  return (
    <li className="mine-row" data-testid="my-player" data-player={x.id} data-game={x.game}>
      <Star id={x.id} name={x.name} />
      <PlayerLink id={x.id} team={x.team} season={season} className="mine-link">
        <Headshot id={x.id} name={x.name} />
        <span className="mine-name">{x.name}<NoteDot id={x.id} /></span>
        <span className="mine-team">
          <TeamCellLogo tri={x.team} /> {x.team}
        </span>
        <span className="mine-when" data-testid="my-player-game">
          {shortDate(x.date)} {x.home ? 'vs' : '@'} {x.opp}
        </span>
        {x.out ? (
          <span className="mine-out" data-testid="my-player-out">
            <span className="dnp-tag plain">{x.out.tag}</span>
            {x.out.detail && <span className="muted"> {x.out.detail}</span>}
          </span>
        ) : (
          <>
            <span className="mine-min" data-testid="my-player-min">
              <strong>{formatMin(x.min!)}</strong> min
            </span>
            <span className="mine-half muted">
              1st half {formatMin(x.half![0])} · 2nd half {formatMin(x.half![1])}
            </span>
            <span className="mine-q4" title={q4Words(x.q4!)} data-testid="my-player-q4">
              <span className="muted">4th</span>
              <span className="mine-track" role="img" aria-label={q4Words(x.q4!)}>
                {x.q4!.map(([a, b]) => (
                  <i key={a} style={{ left: `${(a / LEN) * 100}%`, width: `${((b - a) / LEN) * 100}%` }} />
                ))}
              </span>
            </span>
          </>
        )}
        {newer && (
          <span className="mine-newer not-loaded" data-testid="my-player-newer">
            {shortDate(newer.date)} {newer.home === x.team ? `vs ${newer.away}` : `@ ${newer.home}`}: {NOT_LOADED}
          </span>
        )}
      </PlayerLink>
    </li>
  );
}
