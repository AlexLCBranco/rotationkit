// Day picker shared by the Games tab's By day view (formerly Full Q4's by-date section): ◀ ▶ jump to the previous /
// next day with games, a date input, and "No games on X; showing Y" when the asked date has none.
// arrowKeys: ← / → change the day too (not while typing in a field or with a modifier held).
// RK-35: a "Today" button after ▶ opens today's games, or the newest day with games up to today (domain/today.ts).

import { HINTS } from '../app/hints.ts';
import { useEffect, useRef } from 'react';
import { dayLabel, longDate } from '../app/labels.ts';
import { easternToday, todayTarget } from '../domain/today.ts';
import { PATTERN_CONFIG } from '../domain/config.ts';
import { HelpLink } from './HelpLink.tsx';

const B = PATTERN_CONFIG.blowout;
/** The blowout rule in words, from its settings. */
export const GARBAGE_RULE = `In the 4th quarter and overtime, with under ${B.underSecondsLeft / 60}:00 left in the period, while the margin is ${B.margin}+ (its minutes and the points scored in it). The 3rd quarter never counts as garbage time.`;

interface Props {
  /** Days with games, ascending. */
  dates: string[];
  /** Day shown (null = none). */
  date: string | null;
  /** Day the URL asked for (the note shows when it differs from `date`). */
  asked: string | null;
  onDate: (d: string) => void;
  arrowKeys?: boolean;
  testPrefix?: string;
  /** The "Today" button's action (default: onDate). */
  onToday?: (d: string) => void;
  /** Current time (tests). */
  now?: () => Date;
}

export function DateBar({ dates, date, asked, onDate, arrowKeys = false, testPrefix = 'db', onToday = onDate, now = () => new Date() }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const openPicker = () => {
    const el = input.current;
    if (!el) return;
    try {
      el.showPicker();
    } catch {
      el.focus();
      el.click();
    }
  };
  const i = date ? dates.indexOf(date) : -1;
  const prev = i > 0 ? dates[i - 1] : undefined;
  const next = i >= 0 && i < dates.length - 1 ? dates[i + 1] : undefined;
  const today = easternToday(now());
  const target = todayTarget(dates, today);
  const onTarget = target !== null && target === date;
  const here = onTarget ? ' You are on it.' : '';
  const todayTitle = !target
    ? 'No days with games'
    : target === today
      ? `Open today's games (${dayLabel(today)}).${here}`
      : `No games today. Opens the latest day with games: ${dayLabel(target)}.${here}`;
  useEffect(() => {
    if (!arrowKeys) return;
    const on = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const el = document.activeElement as HTMLElement | null;
      if (el && (el.isContentEditable || /^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName))) return;
      const to = e.key === 'ArrowLeft' ? prev : next;
      if (!to) return;
      e.preventDefault();
      onDate(to);
    };
    addEventListener('keydown', on);
    return () => removeEventListener('keydown', on);
  }, [arrowKeys, prev, next, onDate]);
  return (
    <div className="fq-datebar">
      <button className="gp-arrow" disabled={!prev} onClick={() => prev && onDate(prev)} aria-label="Previous day" title="Previous day with games (←)" data-click={HINTS ? 'go to that day' : undefined} data-testid={`${testPrefix}-prev`}>
        ◀
      </button>
      {/* RK-29: the box shows the day in the site's own words ("Sat · Dec 12, 2026"), the same in every browser; the
          browser's date field lies under it, so pressing the box opens the calendar to pick a day. */}
      <span className="db-day">
        <button type="button" className="db-day-btn" onClick={openPicker} title="Pick a day" data-click={HINTS ? 'pick another day' : undefined} data-testid={`${testPrefix}-day`}>
          <span data-testid={`${testPrefix}-day-text`}>{date ? dayLabel(date) : 'Pick a day'}</span>
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
            <rect x="2" y="3" width="12" height="11" rx="2" fill="none" stroke="currentColor" strokeWidth="1.4" />
            <path d="M2 6.5h12M5 1.5v3M11 1.5v3" stroke="currentColor" strokeWidth="1.4" />
          </svg>
        </button>
        <input
          ref={input}
          type="date"
          className="db-day-input"
          aria-label="Date"
          tabIndex={-1}
          data-testid={`${testPrefix}-date`}
          value={date ?? ''}
          min={dates[0]}
          max={dates[dates.length - 1]}
          onChange={(e) => e.target.value && onDate(e.target.value)}
        />
      </span>
      <button className="gp-arrow" disabled={!next} onClick={() => next && onDate(next)} aria-label="Next day" title="Next day with games (→)" data-click={HINTS ? 'go to that day' : undefined} data-testid={`${testPrefix}-next`}>
        ▶
      </button>
      <button
        type="button"
        className={`db-today${onTarget ? ' on' : ''}`}
        aria-pressed={onTarget}
        disabled={!target}
        onClick={() => target && !onTarget && onToday(target)}
        title={todayTitle}
        data-click={HINTS && onTarget ? '' : undefined}
        data-testid={`${testPrefix}-today`}
        data-target={target ?? ''}
      >
        Today
      </button>
      {asked && date !== asked && (
        <span className="muted db-note" data-testid={`${testPrefix}-note`}>
          No games on {longDate(asked)}; showing {date ? longDate(date) : ''}.
        </span>
      )}
    </div>
  );
}

/** Full Q4's blowout toggle (one rule: games with 4th-quarter garbage time by the blowout rule are left out). */
export function NoBlowoutsToggle({ checked, onChange, label = 'Exclude blowouts' }: { checked: boolean; onChange: (b: boolean) => void; label?: string }) {
  return (
    <label className="toggle" title={`Leaves out games with garbage time in the 4th quarter: ${GARBAGE_RULE}`}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}</span>
      <HelpLink section="garbage" />
    </label>
  );
}
