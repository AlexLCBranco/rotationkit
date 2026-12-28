// RK-22: one team picker for every page. A button shows the chosen team (logo + full name); pressing it opens a panel
// with all 30 teams, East and West side by side, one block per division. Typing narrows the teams, Enter picks the
// first, Esc / a click outside closes, arrow keys move between teams. Desktop: the panel hangs under the button;
// phone: it fills the screen, one conference under the other. `TeamPanel` is the panel alone (RK-20's start page
// reuses it, drawn open).

import { HINTS } from '../app/hints.ts';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { DIVISIONS, PICKER_ORDER, TEAM_BY_TRI, fullName, type Conference, type Team } from '../data/teams.ts';
import { teamName } from '../app/teams.ts';
import { TeamLogo } from './Headshot.tsx';
import { useTapOutside, usePhone } from '../app/phone.ts';

/** Does a team match what was typed? Three letters ("bos"), city ("boston"), nickname ("celtics") or the full name. */
export function teamMatches(t: Team, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return t.tricode.toLowerCase().startsWith(q) || fullName(t).toLowerCase().includes(q) || t.name.toLowerCase().startsWith(q);
}

const CONFERENCES: Conference[] = ['East', 'West'];

/** The 30 teams by division, with the search box on top. `none`: a first choice meaning "no team" (value ''). */
export function TeamPanel({
  value,
  onPick,
  onClose,
  none,
  skip,
  label,
  testId,
  autoFocus = false,
  inline = false,
}: {
  value: string | null;
  onPick: (t: string) => void;
  onClose?: () => void;
  none?: [string, string] | undefined;
  skip?: string | undefined;
  label: string;
  testId: string;
  autoFocus?: boolean;
  /** RK-20: drawn open in the page (Home, desktop), not hanging under a button; no search box of its own. */
  inline?: boolean;
}) {
  const [query, setQuery] = useState('');
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const shown = useMemo(() => PICKER_ORDER.filter((t) => t.tricode !== skip && teamMatches(t, query)), [query, skip]);
  useEffect(() => {
    if (autoFocus) input.current?.focus({ preventScroll: true });
  }, [autoFocus]);

  const buttons = () => [...(box.current?.querySelectorAll<HTMLButtonElement>('.tpk-team:not(:disabled), .tpk-none') ?? [])].filter((b) => b.offsetParent !== null);
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onClose?.();
      return;
    }
    if (e.key === 'Enter' && e.target === input.current) {
      e.preventDefault();
      const first = query.trim() ? shown[0] : undefined;
      if (first) onPick(first.tricode);
      return;
    }
    const step = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    const list = buttons();
    if (!list.length) return;
    const at = list.indexOf(document.activeElement as HTMLButtonElement);
    // from the search box: Down / Right go to the chosen team (or the first), Up / Left stay in the text
    if (at < 0) {
      if (e.target === input.current && step < 0) return;
      e.preventDefault();
      (list.find((b) => b.getAttribute('aria-pressed') === 'true') ?? list[0])!.focus();
      return;
    }
    e.preventDefault();
    if (at + step < 0) return input.current?.focus();
    list[Math.min(list.length - 1, at + step)]!.focus();
  };

  return (
    <div ref={box} className={`tpk-panel${inline ? ' inline' : ''}`} role={inline ? 'group' : 'dialog'} aria-label={label} data-testid={`${testId}-panel`} onKeyDown={onKey}>
      {!inline && (
      <div className="tpk-top">
        <input
          ref={input}
          className="tpk-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Type a team: bos, celtics…"
          aria-label="Find a team"
          data-testid={`${testId}-search`}
          autoComplete="off"
          spellCheck={false}
        />
        {onClose && (
          <button type="button" className="tpk-close" onClick={onClose} data-testid={`${testId}-close`} data-click={HINTS ? 'close this list' : undefined} aria-label="Close">
            ✕
          </button>
        )}
      </div>
      )}
      {none && !query.trim() && (
        <button type="button" className={`tpk-none${!value ? ' on' : ''}`} aria-pressed={!value} title={none[1]} data-value="" onClick={() => onPick('')}>
          {none[0]}
        </button>
      )}
      {shown.length === 0 && <p className="muted tpk-empty">No team matches "{query.trim()}".</p>}
      <div className="tpk-confs">
        {CONFERENCES.filter((conf) => PICKER_ORDER.some((t) => t.conference === conf && teamMatches(t, query))).map((conf) => (
          <div key={conf} className="tpk-conf" data-testid="tpk-conf">
            <div className="tpk-conf-name">{conf}</div>
            {DIVISIONS.filter((d) => d.conference === conf).map(({ division }) => {
              const teams = PICKER_ORDER.filter((t) => t.division === division && teamMatches(t, query));
              if (!teams.length) return null;
              return (
                <div key={division} className="tpk-div" data-testid="tpk-division">
                  <div className="tpk-div-name">{division}</div>
                  {teams.map((t) => {
                    const on = value === t.tricode;
                    return (
                      <button
                        key={t.tricode}
                        type="button"
                        className={`tpk-team${on ? ' on' : ''}`}
                        aria-pressed={on}
                        disabled={t.tricode === skip}
                        title={t.tricode === skip ? 'Already the team above' : inline ? fullName(t) : undefined}
                        data-value={t.tricode}
                        data-click={HINTS ? inline ? `open the newest ${fullName(t)} game` : `${on ? 'keep' : 'pick'} the ${fullName(t)}` : undefined}
                        onClick={() => onPick(t.tricode)}
                      >
                        <TeamLogo teamId={t.id} tri={t.tricode} />
                        <b className="tpk-tri">{t.tricode}</b>
                        <span className="tpk-name">{fullName(t)}</span>
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

/** The button that shows the chosen team and opens the panel. */
export function TeamPicker({
  team,
  onChange,
  label = 'Team',
  testId = 'team-picker',
  none,
  skip,
  prompt = 'Pick a team',
}: {
  team: string | null;
  onChange: (t: string) => void;
  label?: string;
  testId?: string;
  none?: [string, string];
  skip?: string;
  /** The button's words when no team is chosen (default "Pick a team"). */
  prompt?: string;
}) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const phone = usePhone();
  const close = (focus = true) => {
    setOpen(false);
    if (focus) btn.current?.focus({ preventScroll: true });
  };
  useTapOutside(open, () => [wrap.current], () => close(false));
  // Desktop: keep the hanging panel inside the window (it moves left when the button sits near the right edge).
  useLayoutEffect(() => {
    const panel = wrap.current?.querySelector<HTMLElement>('.tpk-panel');
    if (!open || phone || !panel) return;
    panel.style.left = '0px';
    const r = panel.getBoundingClientRect();
    const over = r.right - (document.documentElement.clientWidth - 8);
    if (over > 0) panel.style.left = `${-Math.min(over, r.left - 8)}px`;
  }, [open, phone]);
  // Phone: the panel covers the page, so the page under it must not scroll.
  useEffect(() => {
    if (!open || !phone) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => void (document.body.style.overflow = prev);
  }, [open, phone]);

  const t = team ? TEAM_BY_TRI.get(team) : undefined;
  const text = team ? teamName(team) : (none?.[0] ?? prompt);
  return (
    <div ref={wrap} className={`tpk${open ? ' open' : ''}`} data-testid={testId} data-team={team ?? ''}>
      <button
        ref={btn}
        type="button"
        className="tpk-btn"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`${label}: ${text}. Change`}
        data-click={HINTS ? `${open ? 'close' : 'open'} the list of teams` : undefined}
        title={HINTS ? undefined : `${label}: pick another team`}
        data-testid={`${testId}-button`}
        onClick={() => setOpen((o) => !o)}
      >
        {t ? <TeamLogo teamId={t.id} tri={t.tricode} /> : null}
        <span className="tpk-btn-text">{text}</span>
        <span className="tpk-caret" aria-hidden="true">
          ▾
        </span>
      </button>
      {open && (
        <TeamPanel
          value={team}
          onPick={(v) => {
            close();
            if (v !== (team ?? '')) onChange(v);
          }}
          onClose={() => close()}
          none={none}
          skip={skip}
          label={label}
          testId={testId}
          autoFocus
        />
      )}
    </div>
  );
}
