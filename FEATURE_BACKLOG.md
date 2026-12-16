# Feature backlog — rotationkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are RK-1 and up: a new item takes the highest RK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; RK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

### RK-34 — New section: stars who rest in the middle of the 4th and come back to close
**In short:** A page that lists the main players who start the 4th quarter, sit for a few minutes in the middle of it and return to finish, in games that were close.
**Batch:** I
From the owner, 2026-12-15: "need a section on hoop rotations with main players that get a start the 4th but get a little rest in the the middle of 4th but come back on competitive games (aka the mitchell minutes)".
"Mitchell minutes" is his own nickname and stays off the site (his rule, 2026-11-21: no personal nicknames in public). Page name for now: "4th quarter: rest and return". The rules below are Claude's first version; the page states them in one sentence.
- Counts a player's game when: he is on the court at 12:00 of the 4th, leaves, comes back in the same quarter, is on the court for the last 2:00, and the game is a close game by the rule the Closers table already uses.
- "Main players": the team's top players by minutes per game that season (start with top 5 per team); a switch shows everyone.
- League page, next to "Full 4th quarters" in the menu: one row per player: team, games it happened in out of his close games, usual clock he sits at, usual clock he returns at, usual length of the rest. Sort by any column; newest games behind each row as links to that game's 4th quarter view.
- Team filter and season picker as on the other league pages. Player page: a line "Rest and return in the 4th: 9 of 14 close games" linking here.
- Desktop uses the width (two columns or the games list beside the table); phone: one column, no sideways scroll, no cut text.
**Tests:** unit: a 4th quarter with stints [12:00–7:30, 4:10–0:00] counts; on the whole quarter does not; out and never back does not; back in but subbed out before 2:00 does not; a blowout does not. e2e desktop + phone: the page lists rows, a row's game link opens a `/q4/` page, the player page line matches the page's count.

### RK-35 — "Today" button on the day picker
**In short:** One click on "Today" next to the day arrows jumps to today's games (or the latest day with games).
**Batch:** J
From the owner, 2026-12-15 (screenshot of the Home "Latest games" line: Season chips, Day ◀ Mon · Dec 14, 2026 ▶): "today button feature here".
- A "Today" button right after the ▶ arrow of `DateBar` (so every page that uses `DateBar` gets it; the screenshot is `DayView.tsx`).
- It jumps to today's date when that date is in the picker's list of days; when it is not (no games today, or none played yet and the page only lists played days), it jumps to the newest day in the list. Its tooltip says which day it will open. When the page already shows that day the button is drawn as "on" and does nothing.
- "Today" follows the site's own day rule for late games (read what the code does; do not add a second rule).
- Same height as the arrows, no extra line; phone: stays on the same row, no sideways scroll.
**Tests:** unit: the target day for (today in list / today not in list / empty list). e2e desktop + phone: go back three days with ◀, press Today, the title reads "Latest games" again and the address has no stale `date`.

### RK-36 — Copy as image, for the whiteboard
**In short:** A copy button on the rotation charts that puts a sharp picture on the clipboard, ready to paste on the gauntlet whiteboard, as in CalendarKit.
**Batch:** J
From the owner, 2026-12-15: "rotationkit should have the same copy thing that goes into the gauntlet im sure theres a lot that goes into that figure it out king".
rotationkit has no copy code today (checked 2026-12-15: nothing uses the clipboard). Port calendarkit's, do not write a new one: read `calendarkit/src/components/copyAsImage.ts` (rendering, scale, fonts and logos inlined, transparent background, the "Copied" state on the button) and `calendarkit/src/data/gauntletDay.ts` (CK-76: the copy carries its game day so the gauntlet can file it under that day); footykit's port is `footykit/src/components/copyAsImage.ts` + `Copy.tsx`. Both repos are public on GitHub (AlexLCBranco).
- Where the button is: a game's rotation chart (one button per team's chart and one for both teams together), the 4th quarter view, a player's chart on the player page, and a day's game cards. Same icon and place on every page (top right of what it copies), with a tooltip that says what will be copied.
- The picture: exactly what is on screen for that block, with its title line (teams, date, score) so it can be read alone on a board; no buttons, no hover pop-ups, no page menu, no scroll bars; at least 2× sharpness because the owner resizes it on the board; never cut on the right or at the bottom even when the page itself scrolls.
- The gauntlet already fits a pasted picture to its page (owner's rule, 2026-11-06): check a pasted copy lands at a readable size and report the pixel sizes in the report.
- Works on the public site too (nothing personal in it). Phone: the button is there when the browser can copy pictures, hidden when it cannot.
**Tests:** unit: the picture's size for a chart with 9 and with 15 players (no cut rows). e2e desktop: press copy on a game chart, the clipboard holds one PNG wider than 1,200 px, the button shows "Copied" and returns; the PNG has no button or tooltip pixels (compare against a stored reference of one fixed game). e2e phone: no layout shift from the button.

## Held (needs the owner's "go"; never built from "build the backlog")

_(empty)_
