# Feature backlog — rotationkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are RK-1 and up: a new item takes the highest RK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; RK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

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
