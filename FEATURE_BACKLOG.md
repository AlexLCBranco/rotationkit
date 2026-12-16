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

### RK-37 — Pages start at the left, and the games squares get their own place
**In short:** On a wide screen every page starts at the left edge instead of sitting in the middle, and on a team's page the little games-played squares no longer sit on top of the 4th quarter.
**Batch:** K
**Sites:** both
From the owner, 2026-12-15 (screenshot: Atlanta Hawks, Typical stints, 1,913 px wide window; the GAMES squares of RK-21 start at the chart's right end and cover the last 4th-quarter bars, e.g. Jalen Johnson's 8:20): "start the pages on the left side of the screen instead of centering stuff and with the extra space fix the 4th quarter collumn there cause it got fucked with the new games played and missed feature figure out a new design where the two things aint over eachother cause there is more space on the screen dont cover everything up".
- Left: today `.page` is `max-width: 1200px; margin: 0 auto` (styles.css; wider variants `.wide`, `.main-screen`, `.player-page`, `.fq-layout`). Every page starts at the same left padding as the header's first item; nothing is centred any more. The header and footer line up with the same left edge. Phone: nothing changes.
- The chart keeps its width (a quarter is not stretched just because the window is wide); what is freed is one piece of empty space on the right, which later items fill (RK-42).
- Squares: in `TeamView.tsx` (Typical stints, Heat map) the GAMES column (`GameSquares`, `squaresPerLine`, `squaresWidth`) sits to the right of the chart with a clear gap, never over it: the chart's last pixel and the squares' first pixel are at least 12 px apart at every window width from 1,280 px up. On a window too narrow for chart + squares side by side, the squares wrap under the player's bars or the page scrolls sideways inside the chart box as it does today; they never cover a bar.
- With room (about 1,500 px and up) each player's squares are ONE line, newest game first, so a row is one line high and rows get shorter; below that, as many lines as needed, as today.
- Check the same overlap on the player page and Game by game; fix it wherever the squares or the MIN column touch the last quarter.
**Tests:** e2e desktop at 1,280, 1,536 and 1,920 px on a team with 25+ games: no square's box overlaps any bar's box (compare bounding boxes for every row); the page's first content pixel is within 24 px of the left edge at 1,920; at 1,920 every player's squares are on one line. e2e phone: screenshot unchanged, no sideways page scroll.

### RK-38 — Short stints show their time too
**In short:** A stint too short to hold its minutes inside the bar (under about 2 minutes) now shows the time right next to the bar, so no bar is left without a number.
**Batch:** K
**Sites:** both
From the owner, 2026-12-15 (screenshot: Stephon Castle, Game by game, Nov 23 @ SAC; the thin bar at the start of the 2nd quarter, 1:12 long, has no label while its neighbour reads "7:21 · 4p"): "gotta find a way to display the smaller times man cause the less than 2ish minutes aint showing here really".
Today `barLabels` (domain/stints.ts) draws a label only when it fits inside the bar, and Typical stints already writes a short bar's time outside it, to its right ("1:04" in the Hawks screenshot). Do the same everywhere bars are drawn (`Stints.tsx`: game chart, Game by game, player page, 4th quarter views):
- Order of tries for each bar: (1) minutes and points inside; (2) minutes inside; (3) minutes outside, right of the bar, in the row's text colour, when the gap to the next bar holds it; (4) outside, left of the bar, when that gap holds it; (5) neither gap holds it: the time sits just above the bar in small type, and the row gets the few extra pixels it needs. Labels never overlap each other or a bar.
- Every stint of 20 seconds or more has a visible time on desktop without hovering. Under 20 seconds: hover / tap only, as today.
- Points are added to an outside label only when they still fit; the hover text is unchanged.
- Phone: same rules; if (5) makes a row too tall on 390 px, short stints keep tap-to-read there and the report says so.
**Tests:** unit on the label placing: a 1:12 bar with a free gap on the right → outside right; gaps taken on both sides → above; 0:15 → no label; no two labels overlap in a row built from Castle's Nov 23 @ SAC stints (ids and times read from the data, never typed in). e2e desktop: that game row shows the text "1:12". e2e phone: no sideways scroll.

### RK-39 — Player page: his line for each game, and his averages for the games shown
**In short:** In a player's Game by game list every game shows his points, rebounds and assists next to his minutes, and the line under the list gives his averages over exactly the games you picked.
**Batch:** K
**Sites:** both
From the owner, 2026-12-15 (screenshot: Stephon Castle, 2026-27, Without Fox and Harper, 3 games; rows end in MIN 39:52 / 34:19 / 36:43 and the last line reads "Minutes per game · average 36:57 over 3 games played"): "can i get the players main stats for the game here and the average for the stretch".
- Each game row: after MIN, the columns PTS, REB, AST from that game's box score (`PlayerGame.pts`, `.reb`, `.ast`; the fields exist today). A game he did not play shows a dash in each.
- The line under the list becomes his averages over the games of the selection he played: minutes, points, rebounds, assists, one decimal for the three stats ("Averages over 3 games played: 36:57 min · 14.3 pts · 5.0 reb · 6.7 ast" is the shape; the numbers come from the data). It follows every filter on the page (Last 5 / Last 10 / Season, Home / Away, rest, With… / Without…).
- No other stats: the data has no steals, blocks or shooting splits for every game; never show a stat that is not in the data.
- Column heads have tooltips in plain words ("PTS: points he scored in this game"). Phone: the three columns stay if the row fits at 390 px; if not, they fold into one line under the row ("16 pts · 5 reb · 7 ast").
**Tests:** unit: the averages for a fixed set of games with one game not played (it is left out of the count). e2e desktop: Castle's page with Without Fox and Harper shows three rows whose PTS equal the box score's and an averages line whose points equal their mean. e2e phone: no sideways scroll.

### RK-40 — A private site and a public site from the same code
**In short:** Nothing changes on screen yet: the site learns to tell "my own copy" from "the copy for everyone", so links that are only for you can come back without ever showing to visitors.
**Batch:** L
**Sites:** both
From the owner, 2026-12-15: "if this ever goes live we gonna have a separate version without the links just like with calendarkit"; "we gonna have personal versions and private versions of these websites". Same design calendarkit chose that day (calendarkit `GO_PUBLIC.md`, "Private and public versions": one codebase with a switch; read it first and use the same names so the two repos match).
- One switch read in ONE file (`src/app/site.ts`): `IS_PRIVATE`, true only when the build has the setting `VITE_SITE=private`. No setting, a typo, anything else = public. Public is the default, so a mistake can only hide things, never show them.
- Everything that is only for the owner asks that one switch. Nothing else in the code decides it (no hostname checks, no localStorage).
- Today there is one site, rotationkit.vercel.app, and nobody outside has been sent to it: it becomes the private one (set `VITE_SITE=private` on its Vercel project, Production and Preview). If the Vercel CLI is not logged in, do everything else, leave this item in the backlog with `Blocked: owner must add VITE_SITE=private in the rotationkit Vercel project's Environment Variables, then redeploy?` and say so in the report. Where the public site will live is not decided here.
- The footer of the private build says "Private copy" in small type, so the owner always knows which one he is on. The public build shows nothing.
- The link to calendarkit on a game's score line (`GameLinks.tsx`; it opens the owner's own gauntlet site) becomes private-only.
- New file `SITES.md` at the repo's root, read by BacklogKit (backlogkit BL-60); exact format:
  `Private: <url or "not live yet">` / `Public: <url or "not live yet">` on the first two lines, then `## Only on the private site` with one `- ` line per thing in plain words, then `## Only on the public site` the same way (or `- nothing`). Keep it true in the same commit as any change that adds or removes a private-only or public-only thing; add that rule to this repo's CLAUDE.md.
- From now on every spec in this backlog has a `**Sites:** both | private only | public only` line under `**Batch:**` (calendarkit's rule; no word from the owner = private only).
**Tests:** unit: `IS_PRIVATE` for the setting absent / "private" / "public" / "Private " (only the exact word is private). e2e runs twice, once per build: the public build has no calendarkit link and no "Private copy" anywhere on the Home, a game, a team and a player page; the private build has both. A check script fails the build when the public bundle's files contain the text "hoopsjunkie".

### RK-41 — Box score buttons (Hoops Junkie), on the private site only
**In short:** Next to a game, a small "Box score" button opens that game's box score on Hoops Junkie in a new tab; clicking a blue date still opens the game's rotation page here.
**Batch:** L
**Sites:** private only
From the owner, 2026-12-15: "add links to the hoops junkie box scores for games again on rotationkit"; "wherever a box score direction link fits add it but as a new clickable button just like the gauntlet i think that directly clicking the blue dates should keep directing me to that games rotation page". Claude chat agreed: the date stays the way into the rotation page, the box score is its own button. The links were removed in RK-15 (v0.6.0) for the public; they come back behind RK-40's switch.
- The address: `https://hoopsjunkie.io/games/<US-Eastern date>/<away>-vs-<home>`, lowercase tricodes (docs/DECISIONS.md, 2026-11-05; the same rule calendarkit uses: read calendarkit's link builder and copy its tricode exceptions, do not guess them). One function in `app/gameLinks.ts`, used everywhere.
- The button: the same small button on every page (one component), label "Box score ↗", tooltip "Open this game's box score on Hoops Junkie (new tab)". Look at how the gauntlet's Slate draws its Hoops Junkie button and match it.
- Where: every place that shows one played game: a game's score line (next to the calendarkit icon), each row of every games list (Home's latest games, a team's games, a player's Game by game list, the 4th-quarter pages, the closers page), and the schedule pop-up's played games. A game not played yet has no button.
- The blue dates and the game cards keep opening the rotation page. The button never takes over a row's click.
- Phone: in lists the button is the "↗" alone with the same tooltip on long-press, so rows stay one line.
- Public build: no button, no address, no "hoopsjunkie" text in the files (RK-40's check). Add the line to `SITES.md` under "Only on the private site".
**Tests:** unit: the address for a normal game, a game that ended after midnight UTC, and each tricode exception. e2e private build, desktop + phone: a game page and a player's games list each have the button with the right address and `target="_blank"`; clicking the date still lands on `?game=`. e2e public build: zero such buttons on the same pages.

### RK-42 — Team page, wide screens: a "Last game" card and a player's last 5 games on the right
**In short:** On a wide screen the empty right side of a team's page shows the team's last game, and when you point at a player it shows his last 5 games as small rotation rows.
**Batch:** M
**Sites:** both
**Answered (2026-12-15):** Which of these do you want on the right side: (a) team page "Last game" card; (b) team page, a player's last 5 games; (c) player page game log table; (d) every page, the next game and who is listed out? → "ok to all ur suggestions man": all four. (a) and (b) are this item, (c) is RK-43, (d) is RK-44.
Blocked: waits for rotationkit RK-37
The owner, 2026-12-15: "i think that there should be more stuff on that right side im open to suggestions". The right side is the space RK-37 frees. One right column, shown only when the window has at least 360 px free beside the chart and its squares; below that width, and on a phone, the column is not drawn at all (nothing moves under the chart).
- (a) "Last game" card, at the top of the column: date, opponent, home or away, final score with W or L, who did not play and why (the reasons the box score gives, as RK-21 shows them), and the five who were on the court at the end of the 4th quarter. The card opens that game's rotation page. It follows the page's season, not its other filters, and says so in small type.
- (b) Under it, "Last 5 games" for one player: point at (or click) a player's row and the column shows his last 5 games he played as small rotation rows (date, opponent, the four quarters' bars, MIN), newest first. Click pins him; click again or Esc unpins. With nobody picked it shows the row's hint: "Point at a player to see his last 5 games". Each small row opens that game.
- Reuse the existing bar component (`Stints.tsx`) and RK-38's label rules; no second chart code.
- The column never covers the chart, the squares or a tooltip; the chart's own hover text still works.
**Tests:** unit: the closing five and the not-played list for one fixed game read from the data; last 5 played games skip games he missed. e2e desktop at 1,920 px: the card shows the latest game's score; hovering a row fills "Last 5 games" with 5 rows, clicking pins, Esc unpins; no box overlaps the chart. e2e at 1,280 px and phone: no right column, screenshots unchanged.

### RK-43 — Player page, wide screens: his game log beside the charts
**In short:** On a wide screen a player's page shows a table of his games on the right: date, opponent, minutes, points, rebounds, assists.
**Batch:** M
**Sites:** both
Blocked: waits for rotationkit RK-37
From RK-42's answer, suggestion (c), owner's "ok to all", 2026-12-15.
- A table in the right column of the player page: one row per game of the page's selection (it follows every filter, like RK-39's averages), newest first: date (opens the game's rotation page), opponent with @ or vs, W or L, MIN, PTS, REB, AST. A game he missed is a grey row with the reason. The averages line of RK-39 is the table's last row.
- Shown on the views that have no per-game rows (the charts). On Game by game, where RK-39 already puts these numbers on every row, the table is not drawn twice.
- Only when at least 360 px are free beside the charts; never on a phone. More games than fit: the table scrolls inside its own box, its head stays.
- Column heads use RK-39's tooltips.
**Tests:** unit: rows and order for a fixed selection with one missed game. e2e desktop at 1,920 px: the table's rows equal the selection's games and its PTS equal the box score's; on Game by game the table is absent. e2e 1,280 px and phone: absent, no sideways scroll.

### RK-44 — Next game, and who missed the last one, on team and player pages
**In short:** Team and player pages say when the team plays next and against whom, and who sat out its last game.
**Batch:** M
**Sites:** both
Blocked: waits for rotationkit RK-37
From RK-42's answer, suggestion (d), owner's "ok to all", 2026-12-15.
- A small "Next game" box at the top of the right column (above RK-42's card on the team page, above RK-43's table on the player page): day, time in the visitor's own time zone, opponent, home or away, and the back-to-back mark the schedule pop-up already uses. Read it from the schedule data the site already has (`ScheduleChips.tsx`); no new source.
- Under it: "Missed the last game:" and the names with the box score's reason. The site has NO injury report for games not played yet, so it never says a player "is out" for the next game: the line is about the last game only, and its tooltip says "From the last game's box score. This is not an injury report."
- If the schedule data has no next game (season over, data missing): "No next game in the schedule yet."
- Not on Home, game pages or league pages (the owner's "every page" suggestion is cut to the pages that are about one team; say so in the report). Hidden under 360 px of free space and on a phone, like the rest of the column.
**Tests:** unit: next game for a team mid-season, on the last day of the schedule, and with a game today not played yet; the missed list from a fixed game. e2e desktop at 1,920 px: the box names a real upcoming opponent from the data and the missed line matches the last game's box score. e2e 1,280 px and phone: absent.

## Held (needs the owner's "go"; never built from "build the backlog")

_(empty)_
