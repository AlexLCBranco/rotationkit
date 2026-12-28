// ⚙ Settings (RK-24; was "⚙ Readout"): the chart's switches in one button. Game page: foul-trouble colors, Usual,
// Compact and what the hover readout shows; player page: points on the bars. Private
// site: the numbers a bar's readout shows (RK-57). Every choice is remembered as before.

import { HINTS } from '../app/hints.ts';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { ReadoutSettings } from '../app/readoutSettings.ts';
import { useTapOutside } from '../app/phone.ts';
import { IS_PRIVATE } from '../app/site.ts';
import { NUMBERS } from '../app/stintWords.ts';
import { NAMEABLE, NAME_MAX, names } from '../app/patternNames.ts';
import { MINE } from '../app/watch.ts';
import { patternWords } from '../domain/quarterPatterns.ts';

const LINEUPS: [ReadoutSettings['lineups'], string][] = [
  ['both', 'Both teams'],
  ['mine', 'Hovered player’s team only'],
  ['off', 'Off'],
];

/** `barsOnly`: the player page has no lineup readout, only the points-on-bars option. `toggles`: the page's own
 * switches, shown first. */
export function SettingsMenu({ value, onChange, barsOnly = false, toggles }: { value: ReadoutSettings; onChange: (s: ReadoutSettings) => void; barsOnly?: boolean; toggles?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useTapOutside(open, () => [box.current], () => setOpen(false));
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [open]);
  return (
    <div className="rd-menu" ref={box}>
      <button className="rd-gear" aria-expanded={open} onClick={() => setOpen(!open)} title="Chart settings: colors, rows and what the readout shows" data-click={HINTS ? `${open ? 'close' : 'open'} the settings` : undefined} data-testid="readout-settings">
        ⚙ Settings
      </button>
      {open && (
        <div className="rd-panel" data-testid="readout-settings-panel">
          {toggles}
          {!barsOnly && (
            <>
              <fieldset>
                <legend>Readout: lineups at the hovered moment</legend>
                {LINEUPS.map(([v, label]) => (
                  <label key={v}>
                    <input type="radio" name="rd-lineups" checked={value.lineups === v} onChange={() => onChange({ ...value, lineups: v })} />
                    {label}
                  </label>
                ))}
              </fieldset>
              <label>
                <input type="checkbox" checked={value.stint} onChange={(e) => onChange({ ...value, stint: e.target.checked })} />
                Stint details
              </label>
              <label>
                <input type="checkbox" checked={value.fouls} onChange={(e) => onChange({ ...value, fouls: e.target.checked })} />
                Foul counts
              </label>
            </>
          )}
          {IS_PRIVATE && (
            <fieldset data-testid="readout-numbers">
              <legend>When you point at a bar, also show</legend>
              {NUMBERS.map((n) => (
                <label key={n.key}>
                  <input
                    type="checkbox"
                    checked={!value.off?.includes(n.key)}
                    onChange={(e) => {
                      const { off = [], ...rest } = value;
                      const next = e.target.checked ? off.filter((k) => k !== n.key) : [...off, n.key];
                      onChange({ ...rest, ...(next.length ? { off: next } : {}) });
                    }}
                    data-testid={`readout-number-${n.key}`}
                  />
                  {n.setting}
                </label>
              ))}
            </fieldset>
          )}
          {MINE && <MyNames />}
          <label>
            <input type="checkbox" checked={value.barPoints} onChange={(e) => onChange({ ...value, barPoints: e.target.checked })} data-testid="bar-points-toggle" />
            Points on the bars (“12:00 · 8p”)
          </label>
        </div>
      )}
    </div>
  );
}

/** RK-60: "My names": his own name for each pattern of the First change boxes. */
function MyNames() {
  const mine = names.use();
  return (
    <fieldset className="my-names" data-testid="my-names">
      <legend>My names: what you call a player’s quarter (empty = the plain words)</legend>
      {NAMEABLE.map((k) => (
        <label key={k}>
          <span>{patternWords(k, ['A', 'B'])}</span>
          <input type="text" value={mine[k] ?? ''} maxLength={NAME_MAX} placeholder="Your name" onChange={(e) => names.set({ ...mine, [k]: e.target.value })} data-testid={`my-name-${k}`} />
        </label>
      ))}
    </fieldset>
  );
}
