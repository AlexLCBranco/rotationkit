// RK-18: a team's games list is drawn newest first (latest game on top, the opener at the bottom). Games not played
// yet are newer still, so they sit above the latest game, the furthest one first (the next game right above it).

/** Newest first: by date, then by game id (Cup, play-in and playoff games sort by their date like any other). */
export function newestFirst<T extends { date: string; id: string }>(games: readonly T[]): T[] {
  return [...games].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
}
