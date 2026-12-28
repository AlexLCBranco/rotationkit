// The words above every average: which games, how many, what is missing. Shared by the team page, the player page and the
// whiteboard's widgets (RK-48).

import { HINTS } from '../app/hints.ts';
import { ESTIMATED, FLAGGED, TIDY } from '../app/explain.ts';
import { TipQ } from './HelpLink.tsx';
import { andList, basedOn, describeSelection } from '../app/labels.ts';
import { shortNames } from '../app/names.ts';
import { notInNumbers } from '../domain/notLoaded.ts';
import type { Filters as F, Selection } from '../domain/patterns.ts';
import type { Game } from '../domain/types.ts';
import { PlayerLink } from './Links.tsx';

/** Team-mates in a season (box-score listings + inactive lists), for names and the with/without picker. */
export function rosterOf(games: Game[], team: string) {
  const people = [...games.flatMap((g) => g.players.filter((p) => p.team === team)), ...games.flatMap((g) => (g.inactive ?? []).filter((p) => p.team === team))];
  const names = shortNames(people);
  const minutes = new Map<number, number>();
  for (const g of games) for (const p of g.players) if (p.team === team && p.played) minutes.set(p.id, (minutes.get(p.id) ?? 0) + p.min);
  const teammates = [...minutes.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => ({ id, label: names.get(id) ?? String(id) }));
  return { names, teammates };
}

/** RK-47: " · 1 played game not in these numbers yet", after a line of averages. */
export function NotInNumbers({ n }: { n: number }) {
  if (!n) return null;
  return (
    <>
      {' '}
      <span className="not-loaded" data-testid="not-in-numbers">
        · {notInNumbers(n)}
      </span>
    </>
  );
}

export function SelectionSummary({
  sel,
  missing = 0,
  names,
  seasons,
  onSwitchSeason,
  onClearWW,
  short = false,
}: {
  sel: Selection;
  /** RK-47: played games of this selection with no data yet. */
  missing?: number;
  names: Map<number, string>;
  seasons: string[];
  /** The "same view for an older season" button (none in a widget). */
  onSwitchSeason?: (s: string) => void;
  /** RK-33: the "Show all games" button when no game matches the with/without pick. */
  onClearWW?: () => void;
  /** RK-54: games with a data note as a small "⚠ 2" behind the sentence (each row has its own ⚠). */
  short?: boolean;
}) {
  const n = sel.games.length;
  const older = seasons[seasons.indexOf(sel.season) - 1];
  const ww = sel.withWithout;
  const mode = sel.filters.withWithout?.mode;
  const flagged = sel.games.filter((g) => g.quality).length;
  const games = (k: number) => `${k} game${k === 1 ? '' : 's'}`;
  const who = (ww?.players ?? []).map((id, i) => (
    <span key={id}>
      {i > 0 && ', '}
      <PlayerLink id={id} team={sel.team} season={sel.season}>
        {names.get(id) ?? ww!.names[i]}
      </PlayerLink>
    </span>
  ));
  const plainWho = andList((ww?.players ?? []).map((id, i) => names.get(id) ?? ww!.names[i]!));
  const several = (ww?.players.length ?? 0) > 1;
  return (
    <div className="summary">
      <p className="label" data-testid="selection-label">
        <strong>{describeSelection(sel, names)}</strong> <span className="based">· {basedOn(n, sel.filters.set)}</span>
        <NotInNumbers n={missing} />
        {short && flagged > 0 && (
          <span className="warn" title={`${games(flagged)} here ${flagged === 1 ? 'has' : 'have'} a data note: the row has a ⚠`} data-testid="flag-summary">
            {' '}
            ⚠ {flagged}
          </span>
        )}
      </p>
      {mode && !ww && (
        <p className="groups" data-testid="ww-groups">
          Now pick one or more players for {mode === 'with' ? '“With…”' : '“Without…”'}.
        </p>
      )}
      {ww && (
        <p className="groups" data-testid="ww-groups">
          {several ? (
            <>
              {mode === 'with' ? 'With' : 'Without'} {who} · {games(mode === 'with' ? ww.withGames : ww.withoutGames)}
            </>
          ) : (
            <>
              With {who}: {games(ww.withGames)} · Without: {games(ww.withoutGames)}
            </>
          )}
          {ww.withoutEstimated && <span className="est"> (estimated{TIDY ? <TipQ text={ESTIMATED} testId="est-note" /> : ` — ${ESTIMATED}`})</span>}
          {ww.notWithTeam > 0 && (
            <span className="muted">
              {' '}
              · {games(ww.notWithTeam)} {several ? 'when one of them was not with the team' : 'before/after his time with the team'} not counted
            </span>
          )}
        </p>
      )}
      {ww && sel.candidates === 0 && (
        <p className="note" data-testid="ww-none">
          {mode === 'with'
            ? `No game where ${plainWho} ${several ? 'all played' : 'played'}.`
            : `No game where ${plainWho} ${several ? (ww.players.length === 2 ? 'were both out' : 'were all out') : 'was out'}.`}{' '}
          {onClearWW && (
            <button className="link" onClick={onClearWW} data-click={HINTS ? 'show all games' : undefined} data-testid="ww-clear">
              Show all games
            </button>
          )}
        </p>
      )}
      {onSwitchSeason && (older ? n < 5 : short && n < 3) && (
        <p className="note" data-testid="low-sample">
          {n === 0 ? 'No games' : `Only ${n} game${n === 1 ? '' : 's'}`} {n === 1 ? 'matches' : 'match'} in {sel.season}.{' '}
          {older && (
            <button className="link" onClick={() => onSwitchSeason(older)} data-click={HINTS ? `show the same view for ${older}` : undefined}>
              Show the same view for {older}
            </button>
          )}
        </p>
      )}
      {!short && flagged > 0 && (
        <p className="warn" data-testid="flag-summary">
          ⚠ {flagged} game{flagged === 1 ? '' : 's'} in this selection {flagged === 1 ? 'has' : 'have'} a data note{TIDY ? <TipQ text={FLAGGED} testId="flag-note" /> : ` ${FLAGGED}.`}
        </p>
      )}
    </div>
  );
}

export const withoutWW = (f: F): F => {
  const { withWithout: _, ...rest } = f;
  return rest;
};
