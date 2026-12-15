// RK-29: the site's one date formatter.
import { describe, expect, it } from 'vitest';
import { dayLabel, longDate, shortDate } from '../src/app/labels.ts';

describe('dates (RK-29)', () => {
  it('inside a season: "Dec 12"', () => {
    expect(shortDate('2026-12-12')).toBe('Dec 12');
    expect(shortDate('2026-10-01')).toBe('Oct 1');
  });
  it('with the year: "Dec 12, 2026"', () => {
    expect(longDate('2026-12-12')).toBe('Dec 12, 2026');
    expect(longDate('2027-01-05')).toBe('Jan 5, 2027');
  });
  it('the Home date box: "Sat · Dec 12, 2026"', () => {
    expect(dayLabel('2026-12-12')).toBe('Sat · Dec 12, 2026');
    expect(dayLabel('2026-12-13')).toBe('Sun · Dec 13, 2026');
  });
  it('never numbers only', () => {
    for (const d of ['2025-10-21', '2026-02-28', '2026-12-31']) expect(longDate(d)).not.toMatch(/^\d+[/-]\d+[/-]\d+$/);
  });
});
