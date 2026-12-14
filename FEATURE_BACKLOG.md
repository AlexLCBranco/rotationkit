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

### RK-22 — One team picker: a button that opens all 30 teams by division
**In short:** Instead of a long strip of team chips that scrolls sideways, each page has one button showing the chosen team; pressing it opens all 30 teams at once, grouped by division.
**Batch:** C
From the owner, 2026-12-14, after Claude's live review of the site (1440 px and 390 px): "put everything in man". First suggested for Averages only ("replace both with calendarkit's division-panel team picker, on one line"); the review found the same strip on Games and Leaders too. The design below is Claude's.
Seen live: the strip (`PageRows.tsx`, used by `GameView.tsx`, `TeamView.tsx`, `LeadersView.tsx`) shows 4 of 30 teams at 390 px and about 10 at 1440 px; Averages stacks two strips (TEAM and VERSUS), each with its own scrollbar.
- One control, the same on Games, Averages (TEAM and VERSUS) and Leaders: a button with the team's logo and full name ("Atlanta Hawks"); Leaders' button can also say "All teams", the VERSUS button "No matchup".
- Pressing it opens a panel with all 30 teams, East and West side by side, one block per division, logo + three letters + name. Nothing in the panel scrolls sideways. Desktop: the panel hangs under the button. Phone: it fills the screen, one conference under the other.
- Typing while the panel is open narrows the teams ("bos", "celtics"); Enter picks the first; Esc or a click or tap outside closes it. The chosen team is highlighted. Arrow keys move between teams.
- On Averages, TEAM and VERSUS sit on one line as two buttons with "vs" between them; the VERSUS panel has "No matchup" on top.
- The team-strip chips are removed everywhere; no `<select>` is added (RK-8's rule). Addresses and what a pick does stay exactly as today.
- Build the panel as one component: RK-20's start page will reuse it.
**Tests:** e2e desktop + phone: Games, Averages and Leaders have no sideways-scrolling team strip; the panel shows 30 teams in 6 division blocks with no scroll inside it at 1280 px, and no sideways scroll at 390 px; picking BOS on each page lands on the same address a chip click gave before; typing "bos" + Enter picks Boston; Esc closes; Averages shows TEAM and VERSUS on one line at 1280 px.

### RK-23 — Row labels say what they are: SEASON and VIEW
**In short:** The small labels "WHAT" and "HOW" at the top of each page become "SEASON" and "VIEW".
**Batch:** C
From the owner, 2026-12-14: "put everything in man" (Claude's review, point 10: the labels say nothing).
- "WHAT" → "SEASON" (it sits next to 2026-27 | 2025-26). "HOW" → "VIEW" (Whole game | 4th quarter; Minutes & points | Full 4th quarters). "TEAM", "VERSUS" and "DAY" stay.
- Same change in the breadcrumb, the help page and anywhere else the two words name these rows.
**Tests:** e2e: no page shows a row label "WHAT" or "HOW"; "SEASON" and "VIEW" are there on Games, By day, Averages and Leaders, desktop and phone.

### RK-24 — The chart comes first: filters, legends and settings fold away
**In short:** On a phone the rotation chart is on the first screen instead of two thumbs down; explanations move behind the "?" and the chart's switches behind one settings button.
**Batch:** C
From the owner, 2026-12-14: "put everything in man" (Claude's review, point 1, the worst problem found). The design below is Claude's.
Seen live at 390 × 844: the first player row of the game chart starts about 700 px down, on Averages about 620 px. Before it come: season, view, games button, team strip, score, tags, three checkboxes, Readout, two hint lines, the foul legend (two lines).
- Phone, Averages and player page: the filter groups (Last 5 / 10 / Season, All / Home / Away, rest, Hide blowout time, All games / With / Without) fold into ONE line that says the current choice in words ("Last 5 · All games · Any rest") with "Change" next to it; pressing it opens the same chips as today, and it folds again after a pick. Desktop: the filters stay open as today (desktop shows more, never less).
- Game page, desktop and phone: "Foul trouble colors", "Usual", "Compact (both teams)" and Readout's options live in one "⚙ Settings" button (the Readout button becomes it). Same options, same saved choices.
- Legends and hints leave the page flow on phone and go behind the "?" that already sits next to each term: the foul-trouble legend, the typical-rotation legend, "Hover a row…" / "Tap a row…", "What is a bar?". On desktop they shrink to one line each, under the chart instead of above it.
- Nothing is removed: every option and every explanation is still one tap away.
- Target: at 390 × 844 the first player row starts no lower than 480 px on the game page and 400 px on Averages.
**Tests:** e2e phone: first chart row's top ≤ 480 px on a game page and ≤ 400 px on Averages (default filters); the filter line names the current choice and changes after picking "Last 10"; every option of the old toolbar is reachable from ⚙ Settings and keeps its saved value after a reload. e2e desktop: Averages filters are visible without a click; no legend sits between the page title and the chart.

### RK-25 — Games list: one line per game, every tag in its own place, nothing cut
**In short:** In a team's list of games every row has the same height, each kind of tag always sits in the same column, and no tag is cut with "…".
**Batch:** D
From the owner, 2026-12-14: "The schedule tags are cut with '…' ('B2…', '7in11 · …', 'NBA …'). I hate '…'. Suggested: fixed slots or a second line." Confirmed live, plus rows of different heights (tags stack one to three high, desktop and phone); then "put everything in man".
- Dates lose the year: "Oct 21", not "10/21/2026" (the list is one season; the season is named above it). That width goes to the tags.
- Fixed columns after the score, each as wide as its widest tag in that list: back-to-back ("B2B 1" / "B2B 2"), busy stretch ("7in11 · 3rd"), TV / Cup ("NBA TV", "Amazon", "CUP", "CUP KO"), rest days. An empty slot stays empty, so tags line up down the list.
- A game with two tags of the same kind (seen: "Amazon" + "CUP KO") shows both side by side in that column; the column is sized for it.
- Desktop: one line per row, always. Phone: date, opponent and score on line one; all tags on line two, in the same order, for every row (rows with no tag keep line one only).
- Dragging the list narrower hides whole columns from the right (rest days, then TV / Cup, then stretch, then back-to-back); a tag is whole or absent, never cut. This replaces "badges cut with '…'" in the list.
- Fits with RK-18 (newest first) and RK-19 (pop-up colours): only the row layout changes here.
**Tests:** e2e desktop: every finished-game row of ATL 2026-27 has the same height; no element in the list has cut text (scrollWidth > clientWidth with text-overflow ellipsis); the "B2B" tags share one left edge, the stretch tags another; at the narrowest width no tag is partly shown. e2e phone: rows are one or two lines, never three; no sideways scroll.

### RK-26 — Tag explanations in the games list move behind the "?"
**In short:** The three lines that explain B2B and 3in4 above a team's list of games become one small "?" that opens them.
**Batch:** D
From the owner, 2026-12-14: "put everything in man" (Claude's review, point 11: the legend costs three lines on every visit).
- Above the games list: the opponent box and one "? What do the tags mean" link. Pressing it opens the same explanations (hover pop-up on desktop, tap on phone, like the other "?"), with a link to the help page's "Schedule tags" part.
- By day's three legend lines get the same treatment.
**Tests:** e2e desktop + phone: the games list's first row starts at most 60 px under the opponent box; the "?" opens text naming B2B 1, B2B 2 and the busy stretch; By day shows its first game card at most 200 px from the top at 390 px.

### RK-27 — Phone: the game's title line is tidy
**In short:** On a phone the line with the two teams and the score no longer starts its second line with a stray dot, and both team logos are the same size.
**Batch:** D
From the owner, 2026-12-14: "put everything in man" (Claude's review, point 12).
Seen live at 390 px on ATL @ POR, Dec 12 2026: the date wraps to its own line and starts with "· "; Portland's logo draws as a large wordmark, bigger than Atlanta's.
- When the date and "Final" wrap under the score they start with the date, no leading "·".
- Both logos in the title are drawn in the same square box as the list's logos, whatever the picture's shape.
**Tests:** e2e phone: on that game the title's second line does not start with "·"; both title logos have the same width and height. Run the logo check over all 30 teams' latest games.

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

### RK-20 — A real start page
**In short:** Opening the site lands on a start page made for it, not on whichever team's game was open last.
**Batch:** G
Blocked: waits for rotationkit RK-22
From the owner, 2026-12-14: "we need an actual starting page for hoop rotations it cant just be this hawks page".
Found in the code (`app/route.ts`): "/" opens the remembered team's latest game; only a first visit opens By day (RK-9).
**Answered (2026-12-14):** Should the bare address always open the start page, even for a visitor with a remembered team? → Yes: "hoop rotations home i guess idk".
Asked whether the start page replaces By day in the menu, he said "i dont know what do people usually do here"; Claude's answer: sports sites make the day's games the home page, so By day becomes Home. The design below is Claude's.
**Answered (2026-12-14):** Is this the page (mockup: claude.ai/artifact/WhnFsit2E83QRXJKvb41Md, desktop and phone)? → "good shit man GO". Moved from Held to Ready.
- The bare address always opens Home, for everyone. A remembered team no longer sends the visitor to its latest game.
- Home is today's By day page with a new top part. The menu's "By day" becomes "Home" and moves to first place; the logo and the site name link to it. Old By day addresses (`/games?view=day&date=…`) keep opening the same page on that day.
- Top part, in this order: one line saying what the site is; a large search box "Find a player or team" (the same search as Go anywhere); "Jump back in" with the last team and the last player he opened (hidden on a first visit); the 30 teams by division (RK-22's panel: drawn open on desktop, behind a "Pick a team" button on phone).
- Under it: last night's games with the day arrows, exactly as By day shows them today, and the 4th-quarter minutes panel.
- Phone: the first game card starts on the first screen (390 × 844).
- Needs RK-22 first (the team panel is built there).
**Tests:** e2e desktop + phone: with a remembered team the bare address shows Home, not a game; the menu's first place is "Home" and no place is called "By day"; an old By day address with a date opens that day; typing "bos" in Home's search and pressing Enter opens Boston; "Jump back in" is absent on a first visit and names the last team and player after visiting them; phone: the first game card's top is above 844 px and there is no sideways scroll.

## Held (needs the owner's "go"; never built from "build the backlog")

_(empty)_
