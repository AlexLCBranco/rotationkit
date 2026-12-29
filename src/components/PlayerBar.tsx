// RK-53 (private site): the player page's filters as one bar that stays under the site's header: SHOW, GAMES, WHERE,
// REST, TEAMMATES, BLOWOUT TIME, each with its name over its buttons; Reset, Settings and the copy button at the right
// end. A phone keeps the folded line of filters (Filters.tsx) with "Show" as its first group.

import { HINTS } from '../app/hints.ts';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { usePhone, useTapOutside } from '../app/phone.ts';
import { DEFAULT_FILTERS, withSet, type Filters as F } from '../domain/patterns.ts';
import type { ShowPart } from '../domain/showPart.ts';
import { Filters, SHOWS, WwPlayers, wwNames } from './Filters.tsx';
import { HelpLink } from './HelpLink.tsx';

export interface BarState {
  filters: F;
  show?: ShowPart | undefined;
}

interface Props extends BarState {
  teammates?: { id: number; label: string }[];
  onChange: (s: BarState) => void;
  /** Settings and the copy button. */
  tools?: ReactNode;
  /** RK-69: one half of a comparison has no "Show" (one choice for both halves, over them). */
  noShow?: boolean;
}

function Group({ label, name, children, help }: { label: string; name: string; children: ReactNode; help?: ReactNode }) {
  return (
    <div className="pb-group" role="group" aria-label={label} data-testid={`bar-${name}`}>
      <span className="pb-label">
        {label}
        {help}
      </span>
      {children}
    </div>
  );
}

/** One group's buttons; the picked one is blue. */
function Pick<T>({ value, options, onPick }: { value: T; options: readonly (readonly [T, string, string?])[]; onPick: (v: T) => void }) {
  return (
    <div className="seg">
      {options.map(([v, text, tip]) => (
        <button key={text} type="button" aria-pressed={v === value} title={tip} onClick={() => v !== value && onPick(v)}>
          {text}
        </button>
      ))}
    </div>
  );
}

/** "Without Adebayo", "Without Adebayo +1" (every name in the hover). */
function Teammates({ filters, teammates = [], onFilters }: { filters: F; teammates?: { id: number; label: string }[]; onFilters: (f: F) => void }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useTapOutside(open, () => [box.current], () => setOpen(false));
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [open]);
  const ww = filters.withWithout;
  const button = (mode: 'with' | 'without') => {
    const word = mode === 'with' ? 'With' : 'Without';
    const on = ww?.mode === mode;
    const picked = on ? ww.players : [];
    return (
      <button
        type="button"
        aria-pressed={on}
        aria-expanded={on && open}
        data-value={mode}
        title={picked.length ? `${word} ${wwNames(picked, teammates)}` : mode === 'with' ? 'Only games a team-mate played' : 'Only games a team-mate missed while with the team'}
        data-click={HINTS ? on ? `${open ? 'close' : 'open'} the list of team-mates` : 'pick the team-mates' : undefined}
        onClick={() => {
          setOpen(!(on && open));
          if (!on) onFilters({ ...filters, withWithout: { players: ww?.players ?? [], mode } });
        }}
      >
        {picked.length ? `${word} ${wwNames(picked.slice(0, 1), teammates)}${picked.length > 1 ? ` +${picked.length - 1}` : ''}` : `${word}…`}
      </button>
    );
  };
  return (
    <div className="pb-ww" ref={box}>
      <div className="seg" data-testid="ww-mode">
        <button
          type="button"
          aria-pressed={!ww}
          data-value=""
          title="Every game, whoever played"
          onClick={() => {
            setOpen(false);
            const { withWithout: _, ...rest } = filters;
            if (ww) onFilters(rest);
          }}
        >
          Any
        </button>
        {button('with')}
        {button('without')}
      </div>
      {ww && open && (
        <div className="pb-pop" data-testid="ww-pop">
          <p className="muted">Pick one or more team-mates. {ww.mode === 'with' ? 'Only games they all played stay.' : 'Only games they all missed stay.'}</p>
          <WwPlayers filters={filters} teammates={teammates} onFilters={onFilters} />
        </div>
      )}
    </div>
  );
}

/** RK-54: the bar's height (it can be two lines) as --bar-h on the block it stands in: the heading band pins right under it. */
function barHeight(el: HTMLDivElement | null) {
  const block = el?.parentElement;
  if (!el || !block) return;
  const put = () => block.style.setProperty('--bar-h', `${el.offsetHeight}px`);
  put();
  const ro = new ResizeObserver(put);
  ro.observe(el);
  return () => ro.disconnect();
}

export function PlayerBar({ filters, show, teammates, onChange, tools, noShow = false }: Props) {
  const phone = usePhone();
  const set = (f: F) => onChange({ filters: f, show });
  if (phone) return <Filters filters={filters} {...(teammates ? { teammates } : {})} onFilters={set} {...(noShow ? {} : { show, onShow: (s: ShowPart | undefined) => onChange({ filters, show: s }) })} />;
  const usual = (noShow || !show) && filters.window === 'season' && filters.venue === 'all' && !filters.rest && !filters.withWithout && filters.blowout;
  return (
    <div className="pb" data-testid="filter-chips" ref={barHeight}>
      {!noShow && (
        <Group label="Show" name="show">
          <Pick value={show} options={SHOWS} onPick={(s) => onChange({ filters, show: s })} />
        </Group>
      )}
      <Group label="Games" name="games">
        <Pick value={filters.window} options={[[5, 'Last 5'], [10, 'Last 10'], ['season', 'Season']] as const} onPick={(window) => set({ ...filters, window })} />
      </Group>
      <Group label="Where" name="where">
        <Pick value={filters.venue} options={[['all', 'All'], ['home', 'Home'], ['away', 'Away']] as const} onPick={(venue) => set({ ...filters, venue })} />
      </Group>
      <Group label="Rest" name="rest">
        <Pick
          value={filters.rest}
          options={[[undefined, 'Any'], ['b2b', 'Back-to-back', 'The team also played the day before'], ['rested', 'Rested', 'The team did not play the day before']] as const}
          onPick={(r) => {
            const { rest: _, ...rest } = filters;
            set(r ? { ...rest, rest: r } : rest);
          }}
        />
      </Group>
      <Group label="Teammates" name="teammates">
        <Teammates filters={filters} {...(teammates ? { teammates } : {})} onFilters={set} />
      </Group>
      <Group label="Blowout time" name="blowout" help={<HelpLink section="garbage" />}>
        <Pick value={filters.blowout} options={[[true, 'Hidden'], [false, 'Shown']] as const} onPick={(blowout) => set({ ...filters, blowout })} />
      </Group>
      <div className="pb-end">
        {!usual && (
          <button type="button" className="pb-reset" onClick={() => onChange({ filters: withSet(DEFAULT_FILTERS, filters.set ?? 'regular'), show: undefined })} title="Put every group back to its usual choice" data-testid="bar-reset">
            Reset
          </button>
        )}
        {tools}
      </div>
    </div>
  );
}
