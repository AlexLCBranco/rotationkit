// RK-52 (private site): the player page's left column: the player, his seasons, two short lines (the next game, who
// missed the last one) and the roster. On a computer it stays on screen while the games scroll; on a phone its parts
// lie above the games, as before.

import type { ReactNode } from 'react';
import { usePhone } from '../app/phone.ts';
import { shortDate } from '../app/labels.ts';
import { HINTS } from '../app/hints.ts';
import { andList } from '../app/labels.ts';
import type { Filters } from '../domain/patterns.ts';
import { withoutWW } from './SelectionSummary.tsx';
import { missedLastGame, MISSED_TITLE, nextGame, nextGameWords, sharedFloor } from '../domain/nextGame.ts';
import type { NotPlayed } from '../domain/sideColumn.ts';
import { newerThanLast, NOT_LOADED } from '../domain/notLoaded.ts';
import { easternToday } from '../domain/today.ts';
import { PlayerLink, TeamLink } from './Links.tsx';
import type { PlayerData } from './PlayerGames.tsx';

/** "Next: tonight 8:00 PM vs CHA (home)" and "Missed Dec 25: Goldin · Donaldson". A line with nothing to say is left out. */
export function SoonLines({ data, names, team, season, player, filters, onFilters }: { data: PlayerData; names: Map<number, string>; team: string; season: string; player: number; filters: Filters; onFilters: (f: Filters) => void }) {
  const phone = usePhone();
  const { missing, games, schedule, played } = data;
  const next = nextGame(schedule, team, missing.length ? new Set([...played, ...missing.map((e) => e.id)]) : played, easternToday());
  const last = missedLastGame(games, team, season);
  const newer = newerThanLast(missing, last?.game ?? null);
  const why = (p: { tag: string; detail?: string }) => `${p.tag}${p.detail ? `: ${p.detail}` : ''}`;
  // (a phone has no hover: the "?" there also says each one's reason)
  const them = last && !newer ? sharedFloor(last.out, games, team, season, player) : null;
  const note = last && phone ? `${MISSED_NOTE}\n${last.out.map((p) => `${names.get(p.id) ?? p.name}: ${why(p)}`).join('\n')}` : MISSED_NOTE;
  return (
    <div className="pc-lines" data-testid="soon-lines">
      {next && (
        <p data-testid="next-line" data-game={next.id}>
          <strong>Next:</strong> {nextGameWords(next, new Date())}{' '}
          {next.opp ? (
            <>
              {next.home ? 'vs' : '@'} <TeamLink team={next.opp} season={season}>{next.opp}</TeamLink> ({next.home ? 'home' : 'away'})
            </>
          ) : (
            `(${next.home ? 'home' : 'away'}, other team not known yet)`
          )}
        </p>
      )}
      {newer ? (
        <p data-testid="missed-line" data-game={newer.id}>
          <strong>{shortDate(newer.date)}</strong> {newer.home === team ? `vs ${newer.away}` : `@ ${newer.home}`}: <span className="not-loaded">{NOT_LOADED}</span>
        </p>
      ) : (
        last &&
        last.out.length > 0 && (
          <p data-testid="missed-line" data-game={last.game.id}>
            <strong>Missed {shortDate(last.game.date)}:</strong>{' '}
            {last.out.map((p, i) => (
              <span key={p.id} data-testid="missed-player" data-player={p.id} title={why(p)}>
                {i > 0 && ' · '}
                <PlayerLink id={p.id} team={team} season={season} title={why(p)}>
                  {names.get(p.id) ?? p.name}
                </PlayerLink>
              </span>
            ))}{' '}
            <TipQ text={note} testId="missed-note" />
            {them && them.picked.length > 0 && <WithoutThem {...them} nameOf={(p) => names.get(p.id) ?? p.name} filters={filters} onFilters={onFilters} />}
          </p>
        )
      )}
    </div>
  );
}

const MISSED_NOTE = `${MISSED_TITLE} Tonight's list may be different.`;

/** RK-59: one click = the TEAMMATES filter on "Without" everyone who missed the last game; a second click takes it off. */
function WithoutThem({ picked, never, nameOf, filters, onFilters }: { picked: NotPlayed[]; never: NotPlayed[]; nameOf: (p: NotPlayed) => string; filters: Filters; onFilters: (f: Filters) => void }) {
  const ids = picked.map((p) => p.id);
  const ww = filters.withWithout;
  const on = ww?.mode === 'without' && ww.players.length === ids.length && ids.every((id) => ww.players.includes(id));
  const who = picked.length === 1 ? nameOf(picked[0]!) : 'them';
  const title = [
    `Only games without ${andList(picked.map(nameOf))}.`,
    ...(never.length ? [`Left out: ${andList(never.map(nameOf))}. He was never on the floor with ${never.length === 1 ? 'this team-mate' : 'them'} this season.`] : []),
  ].join('\n');
  return (
    <button
      type="button"
      className="without-them"
      aria-pressed={on}
      title={title}
      data-click={HINTS ? on ? 'show all his games again' : `show only his games without ${who}` : undefined}
      onClick={() => onFilters(on ? withoutWW(filters) : { ...filters, withWithout: { players: ids, mode: 'without' } })}
      data-testid="without-them"
    >
      See him without {who}
    </button>
  );
}

/** A small "?" that says its words on hover (a tap on a phone, TapTips); it opens nothing. */
export function TipQ({ text, testId }: { text: string; testId?: string }) {
  return (
    <span className="help-q" role="note" tabIndex={0} title={text} aria-label={text} data-capture-exclude="true" data-testid={testId}>
      ?
    </span>
  );
}

/** The page in two parts: `side` stays, `children` (his rotations) scroll. */
export function PlayerColumns({ head, seasons, lines, roster, children }: { head: ReactNode; seasons: ReactNode; lines: ReactNode; roster: ReactNode; children: ReactNode }) {
  const phone = usePhone();
  return (
    <div className="pc-layout" data-testid="player-columns">
      <aside className="pc-side" data-testid="player-side">
        <div className="pc-player">
          {head}
          {phone && lines}
          {seasons}
          {!phone && lines}
        </div>
        {roster}
      </aside>
      <div className="pl-main">{children}</div>
    </div>
  );
}
