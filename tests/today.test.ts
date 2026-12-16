// RK-35: the day the "Today" button opens.
import { describe, expect, it } from 'vitest';
import { easternToday, todayTarget } from '../src/domain/today.ts';

describe('Today button (RK-35)', () => {
  const dates = ['2026-12-10', '2026-12-12', '2026-12-14', '2026-12-18'];
  it('today in the list: today', () => expect(todayTarget(dates, '2026-12-14')).toBe('2026-12-14'));
  it('today not in the list: the newest day up to today', () => expect(todayTarget(dates, '2026-12-16')).toBe('2026-12-14'));
  it('today after the whole list: its newest day', () => expect(todayTarget(dates, '2027-05-01')).toBe('2026-12-18'));
  it('every day still to come: the first one', () => expect(todayTarget(dates, '2026-10-01')).toBe('2026-12-10'));
  it('empty list: nothing', () => expect(todayTarget([], '2026-12-16')).toBeNull());
  it('today is the US Eastern date, not the UTC one (11 PM ET is still that day)', () => {
    expect(easternToday(new Date('2026-12-16T06:00:00Z'))).toBe('2026-12-16');
    expect(easternToday(new Date('2026-12-17T03:59:00Z'))).toBe('2026-12-16');
    expect(easternToday(new Date('2026-12-17T05:00:00Z'))).toBe('2026-12-17');
  });
});
