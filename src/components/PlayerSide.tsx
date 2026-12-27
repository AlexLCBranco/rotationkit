// RK-52 (private site): the player page's left column: the player, his seasons, two short lines (the next game, who
// missed the last one) and the roster. On a computer it stays on screen while the games scroll; on a phone its parts
// lie above the games, as before.

import type { ReactNode } from 'react';
import { usePhone } from '../app/phone.ts';
import { shortDate } from '../app/labels.ts';
import { missedLastGame, MISSED_TITLE, nextGame, nextGameWords } from '../domain/nextGame.ts';
import { newerThanLast, NOT_LOADED } from '../domain/notLoaded.ts';
import { easternToday } from '../domain/today.ts';
import { PlayerLink, TeamLink } from './Links.tsx';
import type { PlayerData } from './PlayerGames.tsx';

/** "Next: tonight 8:00 PM vs CHA (home)" and "Missed Dec 25: Goldin · Donaldson". A line with nothing to say is left out. */
export function SoonLines({ data, names, team, season }: { data: PlayerData; names: Map<number, string>; team: string; season: string }) {
  const phone = usePhone();
  const { missing, games, schedule, played } = data;
  const next = nextGame(schedule, team, missing.length ? new Set([...played, ...missing.map((e) => e.id)]) : played, easternToday());
  const last = missedLastGame(games, team, season);
  const newer = newerThanLast(missing, last?.game ?? null);
  const why = (p: { tag: string; detail?: string }) => `${p.tag}${p.detail ? `: ${p.detail}` : ''}`;
  // (a phone has no hover: the "?" there also says each one's reason)
  const note = last && phone ? `${MISSED_TITLE}\n${last.out.map((p) => `${names.get(p.id) ?? p.name}: ${why(p)}`).join('\n')}` : MISSED_TITLE;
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
          </p>
        )
      )}
    </div>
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
