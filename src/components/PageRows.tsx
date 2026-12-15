// RK-8: the page rows under the pinned header (NAV_PATTERN.md §2): Season as chips, never a <select>; the team as
// one button that opens all 30 teams (RK-22, TeamPicker.tsx); View as a small switch; then the page's own controls. They scroll away with the
// page; a page without a Season or a View skips that row. Styles copied from footykit FK-65 (src/components/nav.css).

import type { ReactNode } from 'react';
import { seasonHasPostseason } from '../app/data.ts';
import type { GameSet } from '../domain/gameSet.ts';

export type Option<T> = [value: T, text: ReactNode, tip?: string, label?: string];

/** A segmented switch (View). */
export function Switch<T extends string | number>({ value, options, onChange, label, testId, idPrefix }: { value: T; options: Option<T>[]; onChange: (v: T) => void; label: string; testId?: string; idPrefix?: string }) {
  return (
    <div className="rk-switch" role="tablist" aria-label={label} data-testid={testId}>
      {options.map(([v, text, tip]) => (
        <button
          key={String(v)}
          type="button"
          role="tab"
          aria-selected={value === v}
          className={`rk-switch-btn${value === v ? ' on' : ''}`}
          data-text={typeof text === 'string' ? text : undefined}
          title={tip}
          data-value={v}
          data-testid={idPrefix ? `${idPrefix}-${v}` : undefined}
          onClick={() => value !== v && onChange(v)}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

/** Every option visible as a chip, the chosen one highlighted. */
export function Chips<T extends string | number>({ value, options, onChange, label, testId }: { value: T; options: Option<T>[]; onChange: (v: T) => void; label: string; testId?: string }) {
  return (
    <div className="rk-chips" role="radiogroup" aria-label={label} data-testid={testId}>
      {options.map(([v, text, tip, aria]) => (
        <button
          key={String(v)}
          type="button"
          role="radio"
          aria-checked={value === v}
          aria-label={aria}
          className={`rk-chip${value === v ? ' on' : ''}`}
          title={tip}
          data-value={v}
          data-text={typeof text === 'string' ? text : undefined}
          onClick={() => value !== v && onChange(v)}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

export function SeasonChips({ seasons, season, onChange }: { seasons: string[]; season: string; onChange: (s: string) => void }) {
  return <Chips label="Season" testId="season-chips" value={season} options={[...seasons].reverse().map((s) => [s, s, `The ${s} season`])} onChange={onChange} />;
}

/** RK-13: "Regular season | Postseason" next to the season chips. Only for a season that has postseason games
 * (play-in or playoffs) in the data; picking one switches every average on the page to that set of games. */
export function SetChips({ season, value, onChange }: { season: string; value: GameSet; onChange: (s: GameSet) => void }) {
  if (!seasonHasPostseason(season) && value !== 'post') return null;
  return (
    <Chips
      label="Games counted"
      testId="set-chips"
      value={value}
      options={[
        ['regular', 'Regular season', 'Count regular-season games only'],
        ['post', 'Postseason', 'Count play-in and playoff games only'],
      ]}
      onChange={onChange}
    />
  );
}

/** A labelled part of the rows. */
export const Row = ({ label, children, wide = false, testId }: { label: string; children: ReactNode; wide?: boolean; testId?: string }) => (
  <div className={`rk-prow${wide ? ' rk-prow-wide' : ''}`} data-testid={testId}>
    <span className="rk-prow-label">{label}</span>
    {children}
  </div>
);

/** The rows: `line` (Season + View + Team + small controls on one wrapping line), then each of `wide` on its own line. */
export function PageRows({ line, wide = [] }: { line: ReactNode; wide?: ReactNode[] }) {
  return (
    <div className="rk-prows" data-testid="page-rows">
      <div className="rk-prows-line">{line}</div>
      {wide.map((w, i) => (
        <div key={i} className="rk-prows-line">
          {w}
        </div>
      ))}
    </div>
  );
}
