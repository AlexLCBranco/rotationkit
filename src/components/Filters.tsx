import { useState } from 'react';
import type { Filters as F, Venue, Window } from '../domain/patterns.ts';
import { Switch } from './PageRows.tsx';
import { HelpLink } from './HelpLink.tsx';
import { usePhone } from '../app/phone.ts';

interface Props {
  filters: F;
  /** Team-mates for the with/without picker (id → short name), sorted for display. */
  teammates?: { id: number; label: string }[];
  onFilters: (f: F) => void;
}

const WINDOWS: [Window, string][] = [[5, 'Last 5'], [10, 'Last 10'], ['season', 'Season']];
const VENUES: [Venue, string][] = [['all', 'All'], ['home', 'Home'], ['away', 'Away']];

const VENUE_WORDS: Record<Venue, string> = { all: 'Home and away', home: 'Home games only', away: 'Away games only' };

/** RK-24: the current choice in words, for the folded line on a phone ("Last 5 · All games · Any rest"; home / away and blowout time only when not the usual). */
export function filterWords(f: F, teammates: { id: number; label: string }[] = []): string {
  const win = f.window === 'season' ? 'Season' : `Last ${f.window}`;
  const ww = f.withWithout;
  const parts = [
    win,
    ww ? `${ww.mode === 'with' ? 'With' : 'Without'} ${wwNames(ww.players, teammates) || '(pick a player)'}` : 'All games',
    f.rest === 'b2b' ? 'Back-to-backs' : f.rest === 'rested' ? 'Rested' : 'Any rest',
  ];
  if (f.venue !== 'all') parts.push(VENUE_WORDS[f.venue]);
  if (!f.blowout) parts.push('Blowout time counted');
  return parts.join(' · ');
}

/** RK-33: the picked team-mates by name, "Dončić, L. James". */
export const wwNames = (players: number[], teammates: { id: number; label: string }[] = []) =>
  players.map((id) => teammates.find((t) => t.id === id)?.label ?? 'a team-mate').join(', ');

/** Desktop: every filter open. Phone: one line naming the choice, with "Change"; it opens the same chips and folds
 * again after a pick. */
export function Filters(props: Props) {
  const phone = usePhone();
  const [open, setOpen] = useState(false);
  if (!phone) return <FilterChips {...props} />;
  return (
    <div className="filters-fold" data-testid="filter-fold">
      <button type="button" className="filter-line" aria-expanded={open} onClick={() => setOpen(!open)} data-testid="filter-line">
        <span className="filter-words" data-testid="filter-words">
          {filterWords(props.filters, props.teammates)}
        </span>
        <span className="filter-change">{open ? 'Done' : 'Change'}</span>
      </button>
      {open && (
        <FilterChips
          {...props}
          onFilters={(f) => {
            // the with/without player list opens with "With…" / "Without…": keep it open while players are picked
            // (RK-33: several can be on; "Done" folds it)
            const pickingPlayer = !!f.withWithout && (!props.filters.withWithout || f.withWithout.players !== props.filters.withWithout.players);
            if (!pickingPlayer) setOpen(false);
            props.onFilters(f);
          }}
        />
      )}
    </div>
  );
}

function FilterChips({ filters, teammates, onFilters }: Props) {
  const ww = filters.withWithout;
  return (
    <div className="filters" data-testid="filter-chips">
      <div className="seg" role="group" aria-label="Game window">
        {WINDOWS.map(([w, label]) => (
          <button key={String(w)} aria-pressed={filters.window === w} onClick={() => onFilters({ ...filters, window: w })}>
            {label}
          </button>
        ))}
      </div>
      <div className="seg" role="group" aria-label="Home or away">
        {VENUES.map(([v, label]) => (
          <button key={v} aria-pressed={filters.venue === v} onClick={() => onFilters({ ...filters, venue: v })}>
            {label}
          </button>
        ))}
      </div>
      <div className="seg" role="group" aria-label="Rest">
        {([[undefined, 'Any rest'], ['b2b', 'Back-to-back'], ['rested', 'Rested']] as const).map(([r, label]) => (
          <button
            key={label}
            aria-pressed={filters.rest === r}
            onClick={() => {
              const { rest: _, ...rest } = filters;
              onFilters(r ? { ...rest, rest: r } : rest);
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <label className="toggle">
        <input type="checkbox" checked={filters.blowout} onChange={(e) => onFilters({ ...filters, blowout: e.target.checked })} />
        <span>Hide blowout time</span>
        <HelpLink section="garbage" />
      </label>
      {teammates && (
        <div className="ww">
          <Switch
            label="With or without"
            testId="ww-mode"
            value={ww?.mode ?? ''}
            options={[
              ['', 'All games', 'Every game, whoever played'],
              ['with', 'With…', 'Only games a team-mate played'],
              ['without', 'Without…', 'Only games a team-mate missed while with the team'],
            ]}
            onChange={(mode) => {
              if (!mode) {
                const { withWithout: _, ...rest } = filters;
                onFilters(rest);
              } else onFilters({ ...filters, withWithout: { players: ww?.players ?? [], mode } });
            }}
          />
          {ww && (
            <div className="rk-chips" role="group" aria-label="Players (pick one or more)" data-testid="ww-player">
              {[
                ...ww.players.filter((id) => !teammates.some((t) => t.id === id)).map((id) => ({ id, label: '(not on roster this season)' })),
                ...teammates,
              ].map((t) => {
                const on = ww.players.includes(t.id);
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="checkbox"
                    aria-checked={on}
                    className={`rk-chip${on ? ' on' : ''}`}
                    title={on ? 'Click to take this player out of the pick' : 'Click to add this player to the pick'}
                    data-value={t.id}
                    data-text={t.label}
                    onClick={() =>
                      onFilters({ ...filters, withWithout: { ...ww, players: on ? ww.players.filter((x) => x !== t.id) : [...ww.players, t.id] } })
                    }
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
