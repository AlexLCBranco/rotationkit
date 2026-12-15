# Feature backlog — rotationkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are RK-1 and up: a new item takes the highest RK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; RK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

### RK-28 — No cut text anywhere
**In short:** Nothing on the site ends in "…" any more: long names, tags and the path at the top are shown whole.
**Batch:** E
From the owner, 2026-12-14: "No '…' cut text"; "I hate '…'"; then "put everything in man". The games list is RK-25; this is every other place found live.
- Player names on the game chart and Averages (seen: "Nickeil Alexande…" at 1440 px): desktop sizes the name column to the longest name on that page; phone wraps to a second line (as it already does for "Alexander-Walker").
- By day cards on phone (seen: "Shai Gilgeous-Ale…"): the name wraps to a second line; the five rows of the two teams stay level with each other.
- Player page game rows (seen: a tag followed by "…" on Dec 8 vs BOS and Dec 4 vs PHI): every tag of the game is shown; desktop widens the column, phone puts tags on a second line.
- Path at the top on phone (seen: "Dec 12 · ATL @ P…" and "Whole ga…"): it shows as many parts as fit whole, dropping the earliest first; the last part always shows whole; no part is cut.
- A guard for the future: a test that fails when any text on a page is cut.
**Tests:** e2e desktop + phone, on every route the route screenshots already visit: no element has cut text (text-overflow ellipsis with scrollWidth > clientWidth); the ATL game with Nickeil Alexander-Walker shows his full name at 1280 px; no page scrolls sideways at 390 px.

### RK-29 — Names and dates look the same everywhere
**In short:** A player is written the same way on every chart and table of a page, and a date is written the same way across the site.
**Batch:** E
From the owner, 2026-12-14: "put everything in man" (Claude's review, point 9); "Alignment matters".
Seen live: Averages writes "Jalen Johnson" with a photo in Typical stints but "Johnson" in Heat map, Game by game, "Minutes & fouls" and Closers (the tables with no photo). Dates come as "10/21/2026" (games list), "Dec 12" (player page, Game by game) and "13/12/2026" (By day's date box, which follows the browser's language).
- Desktop: photo + full name in every chart and table that lists players. Phone: last name (two lines when long), photo where the row has room; the same choice for every table of a page.
- Dates: "Dec 12" inside a season's pages; "Dec 12, 2026" where the year is needed (page titles, By day). Never numbers only.
- By day's date box shows "Sat · Dec 12, 2026" in the site's own words, the same in every browser; pressing it still opens the calendar to pick a day.
**Tests:** unit: the one date formatter gives "Dec 12" and "Dec 12, 2026". e2e desktop: on Averages every player cell in the three tabs and both tables has a photo and the full name; e2e with the browser set to pt-BR: By day's date reads "Dec 13, 2026", not "13/12/2026"; no page shows a date like "10/21/2026".

### RK-30 — Player page starts with the player
**In short:** A player's page opens with his photo, his name in big letters and his team at the very top, and on a phone the numbers on his bars no longer run into each other.
**Batch:** F
From the owner, 2026-12-14: "put everything in man" (Claude's review, point 6).
Seen live: his name is small text on the readout line, under the filters; at 390 px it comes after the roster fold, four filter groups and two sentences. On phone, stint labels are drawn outside their bars and on top of each other (Jalen Johnson, 2026-27: "16:23", "17:53", "14:39").
- Top of the page, above the filters: photo, full name as the page's heading, team logo + name (a link to the team's Averages), and the team switch for a player with several teams. The readout line keeps only the readout.
- Phone: a label is drawn only when it fits inside its own bar; otherwise it is left out and a tap on the bar shows it. No label touches another label or lies outside its bar.
- The menu place stays as today (the page sits under Averages).
**Tests:** e2e desktop + phone: the page's first heading is the player's full name and sits above the first filter; phone: on Jalen Johnson 2026-27 no two stint labels overlap and each label's box is inside its bar's box.

### RK-31 — "When he sits" in plain words, one box per quarter
**In short:** The long line of codes that says when a player usually rests becomes four small boxes, one per quarter, that anyone can read.
**Batch:** F
From the owner, 2026-12-14: "put everything in man" (Claude's review, point 5). The design below is Claude's.
Seen live: Averages' "When he sits" column reads "Q1 out ~2:50 (21) · Q1 in ~1:10 (4) · Q2 in ~8:10 (20) · …" and scrolls sideways inside the table even at 1440 px; the player page prints the same sentence.
- Four columns Q1 to Q4 under one heading "First change (usual clock)". A cell shows "sits 2:50" (he usually leaves the court for the first time with 2:50 left) and / or "in 8:10" (he usually comes in with 8:10 left), one per line; an empty cell is "—".
- Hover or tap a cell: the full sentence with the count, from the same numbers as today: "In 21 of 24 games he first sat down with about 2:50 left in the 1st quarter."
- Same rule as today for what is shown (`sitPattern`: seen in at least 3 games). No number changes, only how it is written.
- The player page shows the same four boxes instead of the sentence.
- The table no longer scrolls sideways at 1280 px.
**Tests:** unit: cells for a starter, a bench player and a player with nothing to show. e2e: Averages ATL season, the "Minutes & fouls" table has no sideways scroll at 1280 px, no cell contains "~" or "(21)"; hover on a cell gives the full sentence; phone: no page-level sideways scroll.

### RK-32 — Desktop: the two narrow tables use the empty half of the screen
**In short:** On a computer the "Full 4th quarters" list runs in two columns, and the Closers table gets the list of close games next to it.
**Batch:** F
From the owner, 2026-12-14: "Desktop should use its space: more detail on desktop, never less"; then "put everything in man" (Claude's review, point 7). The design below is Claude's.
Seen live at 1440 px: the Full 4th quarters leaderboard and Averages' Closers table each fill about 40% of the width; the rest is empty.
- Full 4th quarters, 1280 px and wider: the leaderboard flows into two columns side by side (ranks continue in the second), same columns in each.
- Closers, 1280 px and wider: beside the table, the close games it counts (the ones behind "based on N close games"), newest first: date, opponent, score, W / L, each a link to that game's 4th quarter view.
- Phone and narrow windows: as today.
**Tests:** e2e desktop 1280: Full 4th quarters shows two columns and rank 1 is on the left's first row; the Closers list has exactly N rows for "based on N close games" and its first link opens a `/q4/` page. Phone: one column, no sideways scroll.

### RK-33 — With or without several players at once
**In short:** The "With… / Without…" filter takes more than one team-mate, for example games without Dončić and without James.
**Batch:** H
From the owner, 2026-12-15 (screenshot: All games · With… · Without… with the Lakers roster as chips, Ayton picked): "is it possible to select multiple players here so without doncic and lebron for example".
Today (`components/Filters.tsx`, `withWithout: { player, mode }`) holds one player.
- A click on a chip adds or removes that player; any number can be on. "Without…": only games every picked player missed while with the team. "With…": only games every picked player played.
- The line that names the choice says it in full: "Without Dončić, L. James · 4 games". No games match: say so, with one click to clear.
- A link with the filter in it (and the saved default, if the filter is saved) carries every picked player; old links with one player still open right.
- Desktop and phone: the chips keep working as today, the phone's folded line names all picked players without cutting text (RK-28).
- Mixed "with A, without B" is not in this item.
**Tests:** unit: games matched for without [A, B], with [A, B], an empty pick, a player traded mid-season; old one-player URL parses. e2e desktop + phone: pick two players under Without…, the count and the list change, reload keeps both.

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

## Held (needs the owner's "go"; never built from "build the backlog")

_(empty)_
