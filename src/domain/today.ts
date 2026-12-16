// RK-35: the "Today" button of the day picker. "Today" uses the site's one day rule: a game's day is its US Eastern
// date (Game.date comes from the box score's gameEt, so a game that ends after midnight still belongs to the day it
// tipped off). So today is the current US Eastern calendar date.

/** Today's US Eastern date, "YYYY-MM-DD". */
export function easternToday(now: Date = new Date()): string {
  // en-CA formats as YYYY-MM-DD
  return now.toLocaleDateString('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' });
}

/** The day "Today" opens: today when the list has it; else the newest day of the list up to today (no games today);
 *  else (every day of the list is still to come) the list's first day; null for an empty list. `dates` ascending. */
export function todayTarget(dates: readonly string[], today: string): string | null {
  if (dates.length === 0) return null;
  if (dates.includes(today)) return today;
  let best: string | null = null;
  for (const d of dates) if (d <= today) best = d;
  return best ?? dates[0]!;
}
