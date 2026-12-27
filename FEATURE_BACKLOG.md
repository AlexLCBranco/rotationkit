# Feature backlog — rotationkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are RK-1 and up: a new item takes the highest RK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; RK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

From the owner's walk-through of how he uses Hoop Rotations (2026-12-27, Claude chat). His words are in quotes.

### RK-50 — Leaders opens on one night: who played the most 4th quarter or second half
**In short:** Leaders gets "Last night" in front of Last 5 / Last 10 / Season and opens on it: each row is one player's real minutes in one game, with his usual number beside it.
**Batch:** A
**Sites:** private only
**Why (owner, 2026-12-27, in Claude chat):** "lets improve the leaders page on hoop rotations this aint as good as it can be"; "lets start by the leaders page cause it for everyday checking"; what he checks it for: "the league view is just for the top ones and thats the main point like ok today player x played 12 minutes in the 4th or player z played 21 minutes in the second half". On his usual number beside it: "the ususally is useful yeah".
**What:**
1. Today (`src/components/LeadersView.tsx`, `src/domain/leaders.ts` on `quarters.json`): Leaders only has per-game averages over each team's last 5, last 10 or season. One night is only on Home, as a top 10 of 4th-quarter minutes beside the game cards.
2. A fourth choice in the "Games" switch, first in the row: "Last night". Leaders with no choice in its address opens on it. It shows the latest day that has played games with data; Home's day bar (`DateBar.tsx`: ◀ ▶, ← →, the date box, "Today") sits beside the switch and moves to other days, and then the choice reads that day ("Sat, Dec 26"). The day is in the address, so ← → of the browser and a reload keep it.
3. One row per player per game of that day. Columns: rank, player (headshot, name → his page), team (logo + letters), the game ("@ WAS 112-104", a link to that game's rotation chart, 4th-quarter view when the part is the 4th), MIN, PTS, PTS/12, USG%, and "Usually".
4. MIN, PTS and USG% are that game's numbers for the part picked, by the same switches as today: 4th quarter | Second half, Include overtime, Hide garbage time, rank by Minutes | Points | USG%, the team picker. No "at least n games" rule on one night.
5. "Usually": his season per-game number for the same part and the same switches, small and grey beside the night's number ("12:00 · usually 7:10"), for the stat the list is ranked by. Fewer than 3 games played this season: "new" in its place. Never a number from another setting.
6. The first 25 rows show, then "Show all (n)". Ties keep the same rank. Sorting by a column head works as today.
7. A played game whose data is not in yet: RK-47's line over the table ("Game played, data not available yet: LAL @ PHX"), and the list shows the games that are in.
8. A day with no games: Home's own words for it, and the arrows still move.
9. Last 5, Last 10 and Season work as today. Home's top-10 panel stays as it is.
10. Phone (390 px): player, the game, the ranked stat with "usually" under it; the other columns behind the row's tap, as the other Leaders tables do. No sideways scroll.
11. Help page and the line of small words under the switches say what "Last night" and "usually" count.
**Chosen in Claude chat, not yet confirmed by the owner:** 25 rows before "Show all"; "new" under 3 games; private only (he was not asked about the public site).
**Tests:** unit: one day's rows from a fixture for 4th quarter and second half, with and without overtime and garbage time; "usually" for the same settings; ties; the latest day with data. e2e (desktop and phone): /leaders opens on Last night; ▶ ◀ change the day and the address; a row's game link opens that game; "Show all".
**Estimate:** build ~120 min · suite ~6 min

### RK-51 — Leaders: the dots chart is gone
**In short:** The chart of dots at the left of Leaders is removed, and the table takes its place across the page.
**Batch:** A
**Sites:** private only
**Why (owner, 2026-12-27, asked whether he uses the chart):** "bro these charts look fun as a concept but in an everyday setting i need clearer stuff fucking twitter does this all the time \"hEY GuYs lOoK At mY uNnEcEsSeSsArIlY CoMpLicAtEd lOoKiNg gRaPh tHaT iLlUsTrAtEs a vErY SiMpLe IdEa".
**What:**
1. In "Minutes & points" the scatter, its caption and its help text are gone for every choice of Games (Last night, Last 5, Last 10, Season). The table starts at the page's left edge.
2. With the room won, at 1280 px and wider the table runs in two columns side by side with ranks continuing, as Full Q4's season list does (RK-32), so more players fit without scrolling. Narrower: one column.
3. The chart's code and tests are deleted, not hidden. The public build has no Leaders chart either once this ships there; until the owner says so it stays as it is on the public site (`IS_PRIVATE`), and `SITES.md` says it.
**Chosen in Claude chat, not yet confirmed by the owner:** gone from the averages too, not only from Last night; the two-column table.
**Tests:** e2e (desktop and phone): no chart on /leaders; two columns at 1920, one at 390; no sideways scroll.
**Estimate:** build ~40 min · suite ~6 min


## Held (needs the owner's "go"; never built from "build the backlog")

_(empty)_
