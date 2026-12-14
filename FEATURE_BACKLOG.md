# Feature backlog — rotationkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are RK-1 and up: a new item takes the highest RK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; RK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

### RK-17 — Team logos in the leaders tables
**In short:** Where a table shows a team as a small colour block and three letters, it shows the team's logo instead.
**Batch:** A
From the owner, 2026-12-14 (picture: "Q4 minutes leaders", Team column with a colour block + HOU, SAC, NOP ...): "i should get the actual team logos here on hoop rotations".
Found in the code: `DayView.tsx` draws `<span className="swatch">` there, while the rest of the site already uses `TeamLogo`.
- Replace the colour block with `TeamLogo` (same logo size as the games list) in the By day leaders table, the Leaders page, and any other table that still uses the block. The three letters stay next to it and stay a link to the team.
- A logo that fails to load falls back to the colour block. Row height does not grow, on desktop and phone.
**Tests:** e2e: By day and Leaders show an image with the team's name as its label in every Team cell and no `.swatch`; row height equals today's; phone width has no sideways scroll.

### RK-18 — Games list: newest game on top
**In short:** A team's list of games starts with the latest game and goes back in time.
**Batch:** A
From the owner, 2026-12-14 (picture: ATL's list running from 10/21 at the top down to December): "these lists should be from latest game to earliest".
- The games list (`GameList.tsx`) is ordered newest first, on the team's game page and everywhere else the same list is drawn. Opening a team no longer needs a scroll to reach the latest game; the chosen game is still scrolled into view.
- "Previous game / next game" keep their meaning in time (previous = the older one). The ↑ / ↓ keys follow the list as drawn.
- The stretch tags (B2B 1 / 2, "7in11 · 3rd", rest days) keep their meaning; only the order of the rows flips.
**Tests:** unit: order of a season with Cup and play-in games; e2e: ATL's first row is its latest game and the last row the opener; previous / next buttons still move one game back / forward in time.

### RK-19 — Stretch pop-up: green squares for wins, red for losses
**In short:** In the little window that shows a team's busy stretch, games already played are green if the team won and red if it lost.
**Batch:** A
From the owner, 2026-12-14: see calendarkit CK-78 (same pop-up, same request, same picture). Kept identical in both apps.
- In `ScheduleChips.tsx` a finished game's square is green for a win and red for a loss of the team whose list it is; games not played yet keep today's colour, rest days the dashed square, tonight's the yellow outline. A square still opens that game's rotations.
**Tests:** e2e: a stretch with a win, a loss and a game to come shows green, red and today's colour.

### RK-21 — Missed games are shown, never hidden inside an average
**In short:** Wherever the site sums up several games, it shows which of those games each player missed, and flags a player who is out right now.
**Batch:** B
From the owner, 2026-12-14 (picture: Averages, MEM, last 5 games; Ty Jerome "3/5", Scotty Pippen Jr. "2/5", only a small count at the far right): "ty jerome situations where hes been out for a few games should be displayed somehow somewhere and thats for the whole app really cause injuries and absences in general really matter here it cant just generalize stuff".
He left the "how" open; this design is Claude's (the site already knows, per game, played / did not play / not in the box score: `domain/availability.ts`).
- Averages (all three tabs): the "3/5" becomes a row of small squares, one per game of the sample, newest first: filled = played, hollow = in the box score but did not play, crossed = out (not in the box score). Hover or tap a square: date, opponent, what happened; a click opens that game.
- Next to the name, when it applies: "out last 2" (missed the team's latest games, still out) or "back 1 game" (first games after missing 2 or more). Nothing when he played them all.
- A player's bars are built only from the games he played; the page says so once in its legend line ("bars: games played only").
- Player page: the same row of squares over the chosen games, and his missed games appear in his game-by-game list as a thin "did not play · out" row instead of being skipped.
- Game page: no change (it already has its did-not-play rows).
- The site has no reason for an absence (injury, rest, suspension) in its data: show only "out" or "did not play", never guess a reason.
- Works at phone width with no sideways scroll.
**Tests:** unit: squares and the "out last N" / "back N" tag for: played all, missed the middle two, missed the latest two, traded in mid-sample (games before the trade are not "out"); e2e: MEM last 5 shows Ty Jerome with 3 filled and 2 crossed squares, and hover names the dates; the player page lists the missed games.

## Held (needs the owner's "go"; never built from "build the backlog")

### RK-20 — A real start page
**In short:** Opening the site lands on a start page made for it, not on whichever team's game was open last.
From the owner, 2026-12-14: "we need an actual starting page for hoop rotations it cant just be this hawks page".
Found in the code (`app/route.ts`): "/" opens the remembered team's latest game; only a first visit opens By day (RK-9).
Held: what the start page shows is his call. Claude's proposal: "/" always opens one page: last night's games on top (By day, as today), a search box for a player or team, the 30 team logos by division, and "Jump back in" with the last team and player he opened.
