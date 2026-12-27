# Feature backlog — rotationkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are RK-1 and up: a new item takes the highest RK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; RK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

From the owner's walk-through of how he uses Hoop Rotations (2026-12-27, Claude chat). His words are in quotes.
Every item of this walk-through (RK-50 to RK-57) is for the private site, by his word (2026-12-27): "its the same deal as the other websites if this ever goes live there will be a private version and a public version so go all out here this isnt a public version". The public site keeps what it has until he says otherwise.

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
**Chosen in Claude chat, not yet confirmed by the owner:** 25 rows before "Show all"; "new" under 3 games.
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


The player page, from the same walk-through (owner, 2026-12-27, with pictures of Davion Mitchell's page on his 1900 px screen, where the first game row started two thirds of the way down). How he gets there: "the search player thing". What he looks for: "usually its about his second half and or 4th quarter rotation". Colours are not part of these items: "colors are whatever right now we figure that out later". Sketches were shown in Claude chat and are not in the repo: the words here are what was agreed, and the builder shows him the result.

### RK-52 — Player page: a fixed left column with the player, his next game and the roster
**In short:** His photo, name, team, season, next game and the team's roster stand in one column at the left that stays on screen while the games scroll.
**Batch:** B
**Sites:** private only
**Why (owner, 2026-12-27, picture of the page's top left):** "first of all i want the player name picture and team usual minutes to stay fixed on screen on the left side". On the "Next game" box with "Missed the last game": "this thing stays just not as a big ass box ntaking up this much space".
**What:**
1. Where: `PlayerView.tsx`, `RosterPanel.tsx`, `.pl-top`. On a computer the page is two parts: the left column and, right of it, everything about his rotations (RK-53, RK-54). The player no longer has a band across the top.
2. The column, top to bottom: photo and full name (the page's h1, wrapping on two lines if it must, never cut), team logo and name (its link as today; the switch between his teams of the season as today), the season chips, then two short lines, then the roster (`RosterPanel`: names, minutes per game, him highlighted, links keep the filters).
3. The two lines replace the "Next game" box:
   - "Next: tonight 8:00 PM vs CHA (home)" (today / tomorrow / "Sun, Dec 27" by the site's date words; his time). No game scheduled: the line is left out.
   - "Missed Dec 25: Goldin · Donaldson · Johnson": the teammates who missed the team's last game, last names, each one's reason ("DNP", "DNP – CD", the injury words) in its hover; a small "?" at the end says "From the last game's box score. This is not an injury report." Nobody missed it: the line is left out.
4. The column is sticky under the site's header and never scrolls away. If it is taller than the window, the roster scrolls inside it and the player's block stays at its top.
5. Its width is the roster's today, wide enough for the longest roster name with its minutes on one line.
6. Phone: unchanged in shape (the player on top, the "Roster" toggle), with the two short lines under the team in place of the box.
7. The public site keeps today's page until the owner says otherwise; `SITES.md` gets the line.
**Chosen in Claude chat, not yet confirmed by the owner:** the two lines live in the left column (the other choice shown was one thin line over the filters).
**Tests:** e2e desktop: scroll the games to the bottom, the name, the roster and "Next:" are still in view; a long roster scrolls inside the column; hover of a missed player says his reason. e2e phone: no sideways scroll, the two lines show.
**Estimate:** build ~70 min · suite ~6 min

### RK-53 — Player page: the filters become a fixed bar with a name on each group, and "Show" zooms to the 2nd half or the 4th quarter
**In short:** The row of filter buttons is a bar that stays at the top, each group has its name, and a new "Show" group draws only the second half or only the 4th quarter across the full width with the clock on every bar.
**Batch:** B
**Sites:** private only
**Why (owner, 2026-12-27, picture of the filter row):** "this thing should be better designed and fixed as like a menu for the page lets say a header or a sub header". On what the page opens with: "season full game i know what i said about the second half and 4th being more important but seeing if they mirror the 1st and 2nd half minutes is importnat now that im thinking about it".
**What:**
1. One bar across the area right of the left column (RK-52), sticky under the site's header. On his screen it is one line.
2. Its groups, each with a small label over it in the style of the page rows' SEASON / VIEW / TEAM labels: SHOW (Whole game · 2nd half · 4th quarter), GAMES (Last 5 · Last 10 · Season), WHERE (All · Home · Away), REST (Any · Back-to-back · Rested), TEAMMATES (Any · With… · Without…), BLOWOUT TIME (Hidden · Shown; today's "Hide blowout time" tick as a two-way switch like the others, its "?" kept). "Settings" and the copy button stand at the right end.
3. A picked With / Without says who on the button itself ("Without Adebayo"; several: "Without Adebayo +1" with the names in the hover).
4. "Reset" shows at the end only while a group is off its usual choice, and puts every group back.
5. The page opens on Whole game and Season. "Show" is in the address (so ← → and a reload keep it) but is not remembered from one player to the next.
6. "Show" = 2nd half or 4th quarter: every game row draws only that part, stretched over the whole width of the bars; the axis says the clock left (12:00 … 0:00, per quarter for the half); each bar says the clock it ran from and to ("12:00 to 8:38", "5:10 to end") in place of its length, by the same fit rules as today's labels (RK-38); a game he sat the rest of in garbage time says so on the row ("sat the rest · up 24"). The Min column and the average line then count that part only and say so ("4th quarter minutes").
7. Colours stay today's: the picked button of each group is blue as now.
8. Phone: the bar is today's folded line of filters (RK-24) with "Show" added as its first group.
**Chosen in Claude chat, not yet confirmed by the owner:** the group names; the clock range written on bars when zoomed; "Reset"; the zoom not remembered between players.
**Tests:** unit: the bars and labels of a game for 2nd half and 4th quarter, a stint that crosses into the part, a garbage-time end. e2e desktop: the bar is in view after scrolling; Show › 4th quarter changes the address, the bars and the Min column; Reset appears and clears. e2e phone: Show is in the folded filters.
**Estimate:** build ~110 min · suite ~6 min

### RK-54 — Player page: the games start near the top; what stays is in one average line and one heading band
**In short:** The explanation sentences, the squares of games and the empty readout box are gone, so the game rows begin about a quarter of the way down; minutes are split into 1st and 2nd half on every row.
**Batch:** B
**Sites:** private only
**Why (owner, 2026-12-27, picture of the whole page):** "ok back up first of all the focus of this page is about his rotations theres a lot of stupid text before that cut everything non essential". On "All 2026-27 games · based on 31 games · regular season" and the First change boxes: "these 2 stay very important just better positioning". On the "Full Q4s" and "Rest and return in the 4th" lines: "sure now this can stay but like worded and placed better its not very clear". On minutes split by half: "yeah sure lets see how it looks".
**What:**
1. Right of the left column, top to bottom: the bar (RK-53), the average line, the 4th-quarter line, the heading band, the game rows. Nothing else stands over the rows.
2. The average line: "Average, 30 games played: 34:36 · 1st half 17:20 · 2nd half 17:16 · 14.9 pts · 2.6 reb · 8.7 ast" (his real numbers; halves are regulation, overtime said apart when he played any).
3. The 4th-quarter line, right under it, in place of today's two sentences: "4th quarter: played all 12 minutes in 12 of 30 games · rested and came back to finish in 1 of 13 close games". The second count keeps its link to those games (RK-34's rule, unchanged). One "?" at the end holds what was cut from the sentences: regulation only, what a close game is, which games are counted.
4. The heading band, the chart's heading, sticky under the bar:
   - at the left, over the column of dates: the sentence that says which games are listed, as today ("All 2026-27 games · based on 31 games · regular season"), following the filters;
   - over the bars: the four First change boxes, each standing over its own quarter of the bars and as wide as it, in place of the plain "Q1 Q2 Q3 Q4" labels (their wording: RK-55). With "Show" zoomed (RK-53) only the boxes of the shown quarters stand there;
   - at the right: the column heads Min · 1st · 2nd · PTS · REB · AST;
   - under the sentence, still at the left and starting on the same left edge as the game dates below: the squares of games (point 5a).
5a. The squares stay (owner, 2026-12-27, picture of "Games: played 30 of 31" with its squares: "very important has to stay better positioning too but this is key information also has to be aligned with stuff but like did not play and out being different is wiord"). One line: "Played 30 of 31", then one square per game of the selection, newest first, all in the left part of the band (never over the bars; a long season wraps to a second line of squares there). A square's hover says the game and, for a missed one, its reason in the site's own words (`src/app/dnp.ts`); a click scrolls the list to that game's row and marks it for a moment.
   The legend no longer says "did not play" against "out". It names the reason, from the NBA's own reason codes as today, never a guess: "played" (filled), "healthy, not used" (hollow: coach's decision, or no reason given), "injured or away" (the red mark: injury, illness, and every other reason such as G League, personal, suspension). The words "newest first · bars: games played only" go into the "?" of that line.
5. Gone from the page: the sentence that explains "sits 5:00" (it is the hover of a "?" by "First change") and the readout box.
6. The readout (today's line "In Q1 12:00 → out Q1 5:47 · 6:13 · +/- −7 · 0 pts · foul at Q1 9:11") shows only while a bar is pointed at or tapped, in a small pop-up right over that bar, never moving the rows. Its settings stay behind "Settings".
7. Every game row: after Min, two small numbers "1st" and "2nd", his minutes in each half. A thin dashed line runs down all rows at halftime.
8. Everything else on a row stays: the minutes on each bar, the box-score button, the busy marks, the Blowout / Competitive, garbage-time, TV and Q4 tags, "Did not play" rows.
9. Target on a 1920 × 1080 window with the favourites bar on: the first game row's top is no lower than 300 px from the top of the page area, and a test holds it.
10. Phone: the same cuts; the average and 4th-quarter lines wrap; the boxes keep today's place (a line of four) since the bars scroll sideways in their own box.
**Chosen in Claude chat, not yet confirmed by the owner:** the wording of point 3 (he asked for better words and place, and has not seen these); the readout as a pop-up; the halftime line; the squares' new legend words ("healthy, not used", "injured or away"), their place in the band and the click that scrolls to the game.
**Tests:** unit: 1st / 2nd half minutes of a game with a stint across halftime and with overtime; the 4th-quarter line's counts equal today's two. e2e desktop: no readout box until a bar is hovered; each First change box is over its quarter (their left edges match the quarters'); the first row's top ≤ 300 px; band and bar still in view after scrolling. e2e phone: no sideways scroll.
**Estimate:** build ~120 min · suite ~6 min

### RK-55 — First change boxes say his real patterns, each with its count
**In short:** Each quarter's box lists what he actually does in it, most common first, like "Starts, rests 7:00 to 3:30, finishes · 3 games", and never two numbers that come from different games.
**Batch:** C
**Sites:** private only
**Why (owner, 2026-12-27, picture of the Q4 box reading "in 7:00 / sits 7:00"):** "but it cant be wrong u know like what does this square even mean the wording has to be better". Then: "whab about situations like the donovan mitchell minutes where he plays the start of the quarter then gets a rest in the middleish then comes back and plays the end of the quarter".
**What:**
1. Read in the code (`sitPattern`, `sitCells` in `src/domain/patterns.ts`): "sits" is the median clock of his first exit in the quarter over the games he left in it, "in" the median clock of his first entry over the games he came in during it. The two come from different games, their counts are only in the hover, and stacked they read as one sequence ("in 7:00, sits 7:00"; "sits 6:50, in 6:20"). That is the fault.
2. New rule: every game he played is put in exactly one pattern per regulation quarter, by his stints in it (blowout time left out when the filter hides it, as today):
   - "Whole quarter": on the floor from 12:00 to 0:00;
   - "Starts, rests A to B, finishes": on the floor at 12:00, leaves, comes back, on the floor at 0:00 (one rest; A = the clock he sits, B = the clock he is back);
   - "Starts, sits at A": on the floor at 12:00, leaves and does not come back in the quarter;
   - "Comes in at A, finishes": on the bench at 12:00, comes in, on the floor at 0:00;
   - "Comes in at A, sits at B": on the bench at 12:00, comes in, leaves again and stays out;
   - "Did not play it": no time in the quarter;
   - anything else (two rests and so on): "Other".
3. A and B are the median clock left over the games of that pattern only, rounded to 0:10 as today.
4. A box shows up to three lines: the patterns with the most games, each with 3 games or more, most common first, written as above and ending "· n games". The rest is one line "Other · n games" whose hover lists them with their counts. The counts of a box always add up to the games he played in the selection. Fewer than 3 games played: "—" as today.
5. The clock is time left in the quarter; the box's "?" says so once in one sentence, with one worked example from his own numbers.
6. A click on a line shows only those games in the list under it (a filter chip "Q4: starts, rests, finishes ×" over the rows takes it off); in the address, so ← → works.
7. The same rule and words wherever the boxes are: the player page (RK-54 places them), Averages' "Minutes & fouls" table (there each cell shows the first line only, the rest in its hover, so the table keeps its row height), and the gauntlet's "first changes" widget (RK-48, `src/rotakit/blocks.tsx`); the widget's contract number goes up if its data shape changes, said in the report so the gauntlet can follow.
8. The Leaders view "4th quarter: rest and return" (RK-34) keeps its own stricter rule (close games, on the floor for the last 2:00) and its name. The help page says how the two differ in two short sentences.
**Chosen in Claude chat, not yet confirmed by the owner:** three lines a box; the short form in the Averages table; the click that filters the games.
**Tests:** unit: each pattern from fixture stints, a rest that ends exactly at 0:00, blowout time hidden and shown, the counts adding up, the 3-game rule, the medians. e2e: the picture's case no longer has "in" and "sits" on two lines of one box; a click on a line filters the rows and the chip clears it.
**Estimate:** build ~120 min · suite ~6 min

### RK-56 — Pointing at anything clickable says where the click goes
**In short:** Every link, bar, square, name and button shows a small message while you point at it that ends with what a click does, like "Click: open this game's rotation chart".
**Batch:** D
**Sites:** private only
**Why (owner, 2026-12-27, in Claude chat, on the player page):** "hovering over stuff and clicking has to be clearer like gimme a little message as im hovering to know where that would lead me to".
**What:**
1. One hint for the whole site, drawn by the site's own hover texts (`TapTips.tsx` and the `title`s in use today: find every kind and make them one look): it appears about a third of a second after the pointer rests, near the pointer, never under it, never off the screen, and goes when the pointer leaves. It never moves anything on the page.
2. What it says, in this order, short lines: what the thing is, if its own words do not already say it ("Dec 23 vs CHI · L 98-101"); then, always last, what a click does, starting "Click:" ("Click: open this game's rotation chart", "Click: go to Bam Adebayo's page", "Click: show only these 3 games", "Click: scroll to this game below", "Click: open the box score on Hoops Junkie in a new tab"). A link that leaves the site says "in a new tab" and names the site.
3. Every clickable thing has one, on every page: game dates and rows, bars and stints, the squares of games, players' and teams' names and logos, the roster, tags and chips that open something, table heads that sort ("Click: sort by minutes"), the First change lines (RK-55), counts that are links ("1 of 13 close games"), buttons with only an icon, the breadcrumb's parts.
4. A thing that shows a hover text but does nothing on a click says nothing about a click, and has no pointer hand. A thing that is clickable always has the pointer hand and a light hover tint.
5. Where a bar already shows the readout on hover (RK-54), the "Click:" line is the readout pop-up's last line: one pop-up, never two.
6. A guard so it stays true: a test walks each page and fails for any element with a click handler, `href` or `role="button"` that has no hint ending in a "Click:" line (a short allow-list for form controls whose label says it: switches, the date box, text boxes).
7. Phone: no hover there, so nothing changes; a tap does what the hint says.
**Chosen in Claude chat, not yet confirmed by the owner:** the "Click:" wording and its place as the last line; the third of a second; that it covers the whole site, not only the player page.
**Tests:** unit: the hint's text for a game link, a player link, an outside link, a sort head. e2e desktop: the guard of point 6 on Home, a game, a player, a team, Leaders; hover a game date → its hint ends "Click: open this game's rotation chart"; one pop-up over a bar.
**Estimate:** build ~110 min · suite ~6 min

### RK-57 — A bar's readout says his whole line for that stretch: shots, percentages, turnovers and more
**In short:** Pointing at a bar shows, for just that stretch on the floor, his points, shots made and tried with the percentage, threes, free throws, assists, rebounds, turnovers, fouls and plus-minus.
**Batch:** E
**Sites:** private only
**Why (owner, 2026-12-27, picture of the readout box "In Q1 12:00 → out Q1 3:38 · 8:22 · +/- +4 · 2 pts · foul at Q1 10:07"):** "if u gonna give me a box like this u gotta give me more stuff like fg fga percentages turnovers shit like that".
**What:**
1. Today a stint carries its clock, length, plus-minus, points (`ptsS`) and fouls, all worked out from the NBA's play-by-play (`src/domain/stintsPbp.ts`, PROJECT.md "Points per stint"). The same play-by-play is the only source for this item: nothing is estimated or spread from the game's totals.
2. First read what the play-by-play really gives per play and per player (made and missed field goals with 2 or 3, free throws, assists, rebounds off / def, turnovers, steals, blocks) and say the list in the report. Only what it gives is built; a number it does not give is left out of the readout, never shown as 0.
3. The data job stores them per stint, parallel to `stints` like `ptsS`, each event put in a stint by the same rule as points (`stintIndexFor`). A game file says it has them (as `Game.stintPts` does), and a backfill script fills the older games of both seasons, only where the stints match, as the points backfill did. A check: per player and game the stints add up to the box score's totals; a game where they do not is listed in `known-issues.json` and shows only what adds up.
4. The readout (the pop-up of RK-54 on the player page; the readout line of the game chart too), three short lines:
   - "Q1 12:00 → 3:38 · 8:22 on the floor"
   - "2 pts · 1-3 FG (33%) · 0-1 3P · 0-0 FT"
   - "1 ast · 2 reb · 1 TO · 1 foul (Q1 10:07) · +/- +4"
   No attempts: "0-0 FG" with no percentage. A stint across a quarter break keeps today's per-quarter clock line first.
5. "Settings" (the readout's own, `ReadoutMenu.tsx`) lists the new numbers so any can be switched off; all on at first.
6. The same line for the whole selection on a game row: pointing at the row's Min shows that game's line from the box score, and the average line over the rows (RK-54) gains "FG 45% · 3P 38% · 2.1 TO" once every game of the selection has the numbers; until then it says for how many games it has them.
7. The file sizes: say in the report how much bigger a game file and the season's download get, and stop to ask the owner if a page's first load grows by more than a tenth.
8. A game older than the backfill reaches, or one the check dropped: the readout says "shots and turnovers not available for this game" on its second line.
**Chosen in Claude chat, not yet confirmed by the owner:** the three lines and their order; assists, rebounds, threes and free throws added beside what he named; point 6.
**Tests:** unit: the per-stint numbers of a fixture game add up to its box score for every player; a same-clock free throw after a sub lands in the right stint; a stint with no shot. e2e: hover a bar → the three lines; switch "Turnovers" off in Settings → gone.
**Estimate:** build ~150 min · suite ~6 min

"Going all out" on the private site (owner, 2026-12-27: asked for "a list where going all out would improve stuff", then "all ur suggestions are fine and fuck the prop lines"). Prop lines beside his minutes are not planned: paid odds data. Nothing here is for the public site.

### RK-58 — A watchlist: star the players you follow
**In short:** A star on any player puts him on your list; Home opens with your players' last games, and Leaders gets a "My players" switch.
**Batch:** F
**Sites:** private only
**What:**
1. A star beside the player's name on his page, on roster lines (on hover) and on search results. A click adds or removes him; it is kept in the browser (`rk.watch`, by player id) and is in the address of nothing.
2. Home, over "Latest games": "My players", one line each, newest game first: photo, name, team, his last game ("Dec 26 @ BOS"), Min with 1st / 2nd half, his 4th-quarter bar drawn small, and the tag of a missed game with its reason. A click opens his page. No star yet: one line saying how to add one.
3. Leaders: a "My players" switch beside the team picker, on every view (RK-50's Last night too).
4. "Go anywhere" lists the starred players first when its box is empty, before the last five opened.
5. No new request per starred player: "My players" is drawn from files Home already loads, or from one small file the data job writes for it. If neither is possible, stop and ask the owner with the count.
6. An "Export / Import my list" pair in the footer's private part writes and reads one small file with the stars and the notes of RK-61, so a cleared browser loses nothing.
**Tests:** unit: the list's order, a player traded (both teams, one star). e2e desktop and phone: star on the page → he is on Home and in Leaders' switch; export, clear, import.
**Estimate:** build ~90 min · suite ~6 min

### RK-59 — One click: "without the players out tonight"
**In short:** A button on the player page applies every teammate who missed the last game as the Without filter at once.
**Batch:** F
**Sites:** private only
**What:**
1. In the left column's "Missed Dec 25: …" line (RK-52), a small button "See him without them". It sets TEAMMATES to Without those players (RK-33 takes several) and the bar (RK-53) says "Without Goldin +2".
2. It uses the players who missed the team's last game and have played at least one game this season with him; one he has never shared the floor with is left out and the hover says so.
3. Fewer than 3 games match: the page's usual "not enough games" words, with the count, and "Reset" takes it off.
4. The line's own "?" says once that this is the last game's box score, not an injury report: tonight's list may differ.
**Tests:** unit: the players picked; one with no shared game left out. e2e: the click sets the filter and the address; Reset clears it.
**Estimate:** build ~40 min · suite ~6 min

### RK-60 — Your own names for the patterns
**In short:** The patterns in the First change boxes can carry the names you use, starting with "Mitchell minutes" for "starts, rests, finishes".
**Batch:** F
Blocked: waits for rotationkit RK-55
**Sites:** private only
**Why (owner, 2026-11-21):** "Donovan Mitchell minutes" is his name for a player who plays the start of the quarter, rests in the middle and comes back to finish; he did not want his own names on a public site. 2026-12-27: the site is private, "go all out".
**What:**
1. "Settings" gets "My names": one row per pattern of RK-55 with its plain words and a box for his name. "Starts, rests A to B, finishes" comes filled with "Mitchell minutes"; the others are empty. Kept in the browser, and in RK-58's export file.
2. A pattern with a name is written by it everywhere the plain words stand: the boxes ("Mitchell minutes · 7:00 to 3:30 · 3 games"), the filter chip, the hovers (which still say the plain words under the name).
3. Leaders' "4th quarter: rest and return" view takes the same name in its title on the private site, its rule unchanged.
4. "Solo banana minutes" (his name for minutes where a player scores less, 2026-11-21) is not in this item: it has no rule yet. It is idea I-1.
**Tests:** unit: a named and an unnamed pattern's words. e2e: rename one in Settings → the box and the chip say it.
**Estimate:** build ~45 min · suite ~6 min

### RK-61 — Your notes on a player
**In short:** One or more short lines you type about a player show under his name every time you open him, each with the day you wrote it.
**Batch:** F
**Sites:** private only
**What:**
1. In the left column under the two short lines (RK-52): "+ note". A click opens a one-line box; Enter or a click outside saves it (never lost on a click away); each note shows its text and "Dec 27" in small type, newest first, with a hover "×" to delete and a click to edit. Ctrl+Z right after a delete brings it back.
2. Kept in the browser by player id (`rk.notes`), in RK-58's export file.
3. A player with a note has a small dot by his name on roster lines and in "My players" (RK-58); its hover is the newest note.
4. Long notes wrap in the column; nothing is cut with "…".
**Tests:** e2e desktop and phone: add, edit by click, click outside saves, delete and undo; the dot on the roster.
**Estimate:** build ~50 min · suite ~6 min

### RK-62 — No text written for strangers, on every page
**In short:** Every sentence that explains how to read the site moves behind a "?", on all pages, so each page starts with its content.
**Batch:** G
**Sites:** private only
**What:**
1. Go through Home, Games (a game, the 4th-quarter view, Full Q4), Averages, Leaders (its three views) and the player page: every line whose job is to explain a rule, a mark or a number ("players with at least 3 of the last 5…", "Each dot is a player…", the garbage-time rule under Leaders' switches, the tagline on Home) leaves the page.
2. Each goes into the hover of one "?" beside the thing it explains, word for word, and stays on "How to read this". Nothing is deleted from the help page.
3. What stays visible: names of things, counts, and any words that change with the filters (which games are listed, how many).
4. The report lists every line moved, page by page, so he can ask for one back.
5. A test holds the result: on a 1920 × 1080 window the first row of content of each page starts no lower than 300 px from the top of the page area.
**Tests:** e2e desktop: the 300 px rule on every page; each "?" opens its text. Phone: no sideways scroll.
**Estimate:** build ~80 min · suite ~6 min

### RK-63 — From a player, one click to your other tools
**In short:** The player's left column gets a row of small buttons: his page on the StatMuse builder, the team on CalendarKit, tonight's game board on the whiteboard, and the last box score on Hoops Junkie.
**Batch:** G
**Sites:** private only
**What:**
1. Under his team in the left column (RK-52), small labelled buttons in the order he uses elsewhere (HJ, HR is this site, CAL), each opening a new tab, each with RK-56's hint:
   - "StatMuse": the StatMuse builder with this player filled in (the address the gauntlet's Rosters widget already builds for a player: its `src/rosters/links.ts`; copy that rule, do not invent one);
   - "CAL": his team's schedule on the private CalendarKit (gauntlet-home.vercel.app/calendar);
   - "Board": the whiteboard's board of his next game (`?game=<NBA game id>` on gauntlet-home.vercel.app), only when a next game is scheduled;
   - "Box": his team's last game on Hoops Junkie (the link game rows already have).
2. The roster lines get the StatMuse and Box buttons on hover, so a teammate is one click too.
3. `SITES.md` gains these as private-only lines.
**Tests:** unit: each address from a fixture player and game. e2e: the four buttons and their hints; no Board button with no next game.
**Estimate:** build ~50 min · suite ~6 min

### RK-64 — The private site can live at gauntlet-home.vercel.app/rotations
**In short:** Nothing changes on screen yet: the private site is built so it also works under the same address as your other apps.
**Batch:** H
**Sites:** private only
**Why:** his bets (bettracker) and his injury marks (the whiteboard) live at gauntlet-home.vercel.app, behind his login and in that address's own browser storage. A site at rotationkit.vercel.app can read neither. CalendarKit, footykit and bettracker are already served under that one address by the gauntlet's rewrites.
**What:**
1. The private build is served under the path `/rotations/` (Vite `base`, the per-page HTML files of RK-14, the widgets' files under `/rotations/rotakit/`, `version.json`, the data files), as calendarkit is under `/calendar/`. Read how calendarkit and bettracker did it first (calendarkit's `vercel.json` and base; bettracker BT-80 / BT-83) and follow the same shape.
2. Until the gauntlet's rewrite exists (gauntlet GT-146) the site keeps answering at rotationkit.vercel.app exactly as today: old addresses (`/?game=`, `/player/…`, `/leaders`) still open the same pages there.
3. The public build is untouched: it stays at the root of its own address.
4. Every link the site writes to itself goes through one helper that adds the base, and a test scans the built files for a root-absolute link that would miss it.
5. Vercel budget (owner, 2026-12-27: "is anything anywhere costing a lot of requests here"): count the requests of one load of Home, a game, a player page and Leaders at the old address, and say them in the report. This item changes none of them.
**Tests:** e2e desktop and phone run against the build served under `/rotations/`: every route, a deep link, the widgets' manifest. Unit: the helper.
**Estimate:** build ~120 min · suite ~6 min

### RK-65 — Hoop Rotations moves to gauntlet-home.vercel.app/rotations
**In short:** The private site's address becomes gauntlet-home.vercel.app/rotations; the old address sends you there and brings your settings along.
**Batch:** H
Blocked: waits for gauntlet GT-146
**Sites:** private only
**What:**
1. A browser on rotationkit.vercel.app is sent to the same page under gauntlet-home.vercel.app/rotations by the page itself (never a server redirect by host: the gauntlet fetches the pages from the old address, as bettracker's BT-83 found), keeping the rest of the address.
2. What the browser kept for the old address goes along once: the last team and last players (`rk.team`, `rk.recent`), the readout settings, the stars, names and notes of RK-58 to RK-61. Use the way calendarkit took its notes along; say in the report what was moved.
3. `SITES.md`: "Private: https://gauntlet-home.vercel.app/rotations".
4. The widgets' files answer at both addresses until gauntlet GT-146 reads the new one.
5. Vercel budget: a page reached through the gauntlet's rewrite may count on both projects. Before switching the move on, count one load of Home, a game, a player page and Leaders at the new address against RK-64's numbers. If a page costs more than twice what it did, or more than 60 requests, do not switch it on: leave the item with a `Blocked:` question to the owner that says the numbers.
**Tests:** e2e: an old address lands on the new one with the same page; the stored keys are there after the move.
**Estimate:** build ~70 min · suite ~6 min

### RK-66 — Your bets on a player's page
**In short:** A game row where you had a bet on him shows it ("25 pts · lost by 1"), and the left column says your record on him.
**Batch:** I
Blocked: waits for rotationkit RK-65, bettracker BT-283
**Sites:** private only
**What:**
1. The player page asks bettracker once per player opened, never again while that page stays open, and not at all for a player the owner has no bet on once a first answer said so that day (kept for the day in the browser). It asks bettracker once for this player's bets (BT-283, same address, his login cookie; not logged in or no answer: nothing is shown and nothing breaks, with one quiet line "Log in to BetTracker to see your bets here" and its link).
2. On a game row with a bet on him: a small mark after the tags with the pick and how it ended in bettracker's own words and colour ("25 pts · Lost by 1", "4 4q pts · Won"); several bets: one mark each; a click opens that bet in bettracker.
3. With "Show" on the 4th quarter or 2nd half (RK-53), a bet on that part of the game is marked brighter than the others.
4. Left column: "Your bets on him: 7 · 3-4 · −1,2u" (bettracker's own count and units, never worked out here), a link to his page in bettracker's "Players & teams".
5. No money amount is ever stored by this site; what it shows is what the answer says, for as long as the page is open.
**Tests:** unit: marks from a fixture answer, a game with two bets, no answer. e2e with a stubbed answer: the marks, the record line, the logged-out line.
**Estimate:** build ~80 min · suite ~6 min

### RK-67 — Players you marked out on the whiteboard show as out here
**In short:** A player you marked out or doubtful in the whiteboard's Rosters or Injuries widget carries that mark on rosters and on his own page here.
**Batch:** I
Blocked: waits for rotationkit RK-65
**Sites:** private only
**What:**
1. The whiteboard keeps his marks in the browser under `gauntlet:player-marks` (gauntlet `src/rosters/marks.ts`). At the shared address this site can read it. Read the shape there first and copy its reader; this site only reads, never writes it.
2. A player with a mark for today's app day (or with no day, if the marks have none): the same chip and words as the whiteboard's ("Out", "Maybe") by his name on roster lines, in "My players" (RK-58) and at the top of his own page, with the hover "You marked this on the whiteboard".
3. RK-59's button uses these marks when there are any for his team today ("See him without the players you marked out"), and the last game's absences otherwise; the button's words say which.
4. A change made on the whiteboard in another tab shows here without a reload (the browser's storage event).
**Tests:** unit: the reader on the gauntlet's fixture shapes. e2e: write a mark into storage → the chip on the roster and on his page; RK-59's button names the marked players.
**Estimate:** build ~60 min · suite ~6 min

### RK-68 — Tonight's game while it is played
**In short:** A game in progress shows each player's stretches on the floor so far, refreshed about once a minute while you have it open.
**Batch:** J
**Sites:** private only
**What:**
1. Today the data comes from a job that runs hourly on game nights, so a live game is up to an hour behind. This adds a live read for the one game on screen.
2. A small server function on this site reads that game's play-by-play from the NBA's feed and answers the stints so far, built by the same code as the finished games (`stintsPbp.ts`), nothing else. The browser asks it once a minute only while a live game's page (or the page of a player whose team is playing) is open and its tab is in view; never in the background, never for finished games.
3. The page says "LIVE · Q3 4:12 · updated 20 s ago" in red beside the score, the bars grow, and the player on the floor now has his open stint drawn to the current clock. When the game ends the page goes back to the stored data once the job has it, and says "final, full data in up to an hour" until then.
4. Vercel budget, measured before it ships: the requests one watched game costs (expected about one a minute, so a few hundred a game). Say the number in the report. If one game costs more than 500, stop and ask the owner.
5. The feed not answering: the last good stints stay, with "live data stopped at Q3 4:12".
**Chosen in Claude chat, not yet confirmed by the owner:** once a minute; the 500-request stop.
**Tests:** unit: stints from a half-played fixture play-by-play equal the first half of the finished one. e2e with a stubbed function: the LIVE line, a bar that grows between two answers, no request when the tab is hidden.
**Estimate:** build ~150 min · suite ~6 min

## Held (needs the owner's "go"; never built from "build the backlog")

_(empty)_
