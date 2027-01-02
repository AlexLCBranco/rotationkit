# Built — rotationkit

Shipped work only, newest first. Planned work is in `FEATURE_BACKLOG.md`, never here.
Entries dated before 2026-11-16 were backfilled from the git commit messages (data, docs, test-only, merge and
spec commits left out). New entries name their backlog ID (see CLAUDE.md, "Feature backlog, built list and ideas").

## 2027-01-02
- Numbers over a quarter's gap always fit, also in other letters (v0.51.1)
  On some computers a number with many 1s ("11:01") could be cut at the end of a bar.
- RK-73 — Links to databallr on a player's page (v0.51.0)
  On your own copy, two more buttons under a player's team, "WOWY" and "Stat line shift", open databallr already on him.
- RK-72 — Quarters are four separate blocks (v0.50.0)
  Every chart of a whole game is cut into a block per quarter, right under its box or name, with a wider gap at halftime; a stretch that goes on after a quarter ends has one number, over the gap.

## 2026-12-31
- Narrow windows: also with wider letters (v0.49.1)
  On a computer or phone whose own letters are wider, the tables on a player's page and the names on Home fit too.
- RK-71 — Narrow windows and split screen (v0.49.0)
  Every page fits half a screen and your smaller monitor: the games list folds behind "☰ Games", the bars get the width, and no page or table goes sideways from half a small screen up; the public site fits every width from a small phone to a very wide monitor.
- RK-68 — Tonight's game while it is played: taken out again (v0.48.0)
  The NBA lets neither our server nor your browser read a game while it is played, so the "LIVE" marks and the live page are gone from your own copy; a game shows up after it ends, usually within an hour.

## 2026-12-29
- RK-70 — The Heat map is removed (v0.47.0)
  A team's Averages page has two views, "Typical stints" and "Game by game"; the Heat map is gone.
- RK-69 — Compare: two players, or one player against himself (v0.46.0)
  On your own copy, "Compare" on a player's page puts a second set of bars under the first on the same clock: another player, the same player in other games, or one game against his usual, with a line between them that says what is different.

## 2026-12-28
- The page of a game being played, not working on the live site yet (v0.45.0)
  On your own copy, a game being played is marked "LIVE" and opens a page made to show the bars so far, but the NBA does not let our server read it, so the page says "The live data does not answer right now".
- RK-63 — From a player, one click to your other tools (v0.44.0)
  On your own copy, a player's page has small buttons under his team: StatMuse (the builder with his name filled in), Box (his team's last box score), CAL (his team's schedule) and Board (the whiteboard's board of the next game); point at a name on the roster for that player's StatMuse and Box.
- RK-62 — No text written for strangers, on every page (v0.43.0)
  On your own copy, the sentences that explain a page stand behind a small "?" next to the thing they explain, so every page starts with its content; "How to read this" has them all in one list.
- Game page: going back to the chart is faster (v0.42.3)
  The closed "lineups" lists under the chart are now made only when you open them.
- Game page: a click on a player's name always works, also right when the page opens (v0.42.2)
  The names were made again each time the chart was drawn again, so a click at that moment could get lost.
- Roster: the ☆ stands left of the name, so the longest names keep their line (v0.42.1)
  On your own copy, with wider letters "Gilgeous-Alexander" no longer ran out of its place on the roster.
- RK-61 — Your notes on a player (v0.42.0)
  On your own copy, "+ note" on a player's page keeps short lines you type about him, each with its day; a small yellow dot by his name on the roster and in "My players" shows the newest one.
- RK-60 — Your own names for the patterns (v0.41.0)
  On your own copy, "Settings" on a player's page has "My names": a player who starts a quarter, rests and comes back to finish it is now called "Mitchell minutes" in the First change boxes, on Averages and on Leaders, and you can name the other patterns too.
- RK-59 — One click: "without the players out tonight" (v0.40.0)
  On your own copy, "See him without them" under who missed the last game shows only the games all those team-mates missed; a second click or "Reset" shows all games again.
- RK-58 — A watchlist: star the players you follow (v0.39.0)
  On your own copy, a ☆ next to a player's name puts him in "My players": Home shows his last game in one line, Leaders has a "My players" switch, and "Export my list" at the bottom of every page keeps the list safe in a small file.
- RK-57 — A bar's readout says his whole line for that stretch: shots, percentages, turnovers and more (v0.38.0)
  On your own copy, pointing at a bar shows, for just that stretch, his points, shots with the percentage, threes, free throws, assists, rebounds, turnovers, fouls and plus-minus; Settings can switch each one off.

### Internal
- Copy-as-picture test: it waits until the dashed "usual" outlines are on the chart before it copies
- Name-links test: it has the chart drawn again with the "Foul trouble" switch, which works with any font (GitHub's is wider)

## 2026-12-27
- RK-56 — Pointing at anything clickable says where the click goes (v0.37.0)
  On your own copy, a small message shows while you point at a link, bar, square, name or button, and its last line says what a click does, like "Click: open this game's rotation chart"; a click on a bar on a player's page now opens that game.
- Averages: every row of "Minutes & fouls" stays two lines high, also with wider letters (v0.36.1)
  On your own copy, the First change boxes in the table get all the room that is left, so their words do not take a third line.
- RK-55 — First change boxes say his real patterns, each with its count (v0.36.0)
  On your own copy, each quarter's box lists what he really does in it, most common first, like "Starts, rests 7:10 to 3:20, finishes · 14 games", and a click on a line shows only those games; Averages and the gauntlet's first changes say it the same way.
- Player page: in a narrow window the "OUT" tag no longer sticks out of its place (v0.35.1)
  On your own copy, the reason he missed a game now breaks onto a second line in a narrow window.
- RK-54 — Player page: the games start near the top, under one average line and one heading that stays (v0.35.0)
  On your own copy, the long sentences and the empty box over the games are gone, each First change box stands over its own quarter, every row has his minutes per half, and a bar's details pop up over it.
- RK-53 — Player page: the filters are a bar that stays, and "Show" zooms to the 2nd half or the 4th quarter (v0.34.0)
  On your own copy, the filter buttons are one bar that stays at the top with a name on each group, and "Show" draws only the 2nd half or the 4th quarter of every game, with the clock on every bar.
- RK-52 — Player page: a left column that stays, with the player, his next game and the roster (v0.33.0)
  On your own copy, his photo, name, team, season, next game, who missed the last game and the roster stand in one column at the left that stays on screen while the games scroll.
- RK-51 — Leaders: the dots chart is gone (v0.32.1)
  On your own copy, the chart of dots on Leaders is gone and the table starts at the left edge, in two columns side by side on a computer.
- RK-50 — Leaders opens on one night: who played the most 4th quarter or second half (v0.32.0)
  On your own copy, Leaders opens on "Last night": each line is one player's real minutes in one game, with what he usually plays beside it, and arrows for other days.

## 2026-12-25
- RK-49 — Whiteboard widgets: a look made for the whiteboard, not the website's (v0.31.0)
  Nothing changes on the site itself: the player bars, the game chart and the first changes that the gauntlet shows are now compact, with one title line and text you can read.

### Internal
- Tests of Home and a player's rows no longer fail while a game of today is played but not loaded: their clock stands on the day after the last loaded game

## 2026-12-24
- Only the gauntlet can read the whiteboard widgets' files and the rotation data from another site (v0.30.1)
  Until now any website could read them, because the host allows that unless told otherwise.
- RK-48 — A widget kit for the whiteboard: player bars, one game's chart, a team's first changes (v0.30.0)
  Nothing changes on the site itself: it now offers three of its views as live widgets that the gauntlet whiteboard can show instead of pasted screenshots.
- RK-47 — A game that was played but is not loaded yet says so (v0.29.0)
  On your own copy, a played game that is still missing from the numbers now says "Game played, data not available yet" in the games lists, the averages, the "Next game" box and on Home.

## 2026-12-23
- RK-46 — Player page: back-to-back and 3-in-4 marks on each game (v0.28.0)
  On your own copy, every game row on a player's page shows if the team was on a back-to-back, in a busy stretch like 3 games in 4 nights, or had a long rest (2 days or more).

### Internal
- Full checks that wait stand in line, first come first served; a session the build runner started goes first (`scripts/full-check.mjs`, backlogkit BL-77)
- Phone games-list test: its swipe now ends with a resting finger, so the browser no longer swallows the tap after it (v0.28.0)
- Only one full check runs on the PC at a time: a second one waits its turn (`scripts/full-check.mjs`, backlogkit BL-76)

## 2026-12-22

### Internal
- Saving the backlog, ideas and reports no longer uses up one of Vercel's 100 deployments a day (backlogkit BL-74)
  Checked live: the push with this change made exactly one deployment; this line was then saved in a push of its own, to check that it makes none.

## 2026-12-21
- RK-45 — Player page: the rotation bars are the page (v0.27.0)
  On your own copy, a player's rotation bars are twice as tall and fill the whole width with bigger minutes, the "His games" table is gone, his averages sit right above the bars, and "Next game" is beside his name.
### Internal
- Checks green again: the missed-games tests pick a player who fits from the data, and the "Last 5 games" test pins the player before clicking (v0.27.0)

## 2026-12-18
### Internal
- Data update unblocked: the "Next game" test reads a frozen copy of the schedule, so it no longer fails once the game it names has been played (v0.26.1)

## 2026-12-16
- RK-43 — Player page, wide screens: a table of his games beside the page (v0.26.0)
  On a wide screen a player's page shows, under "Next game", a table of the games picked by the filters: date, opponent, W or L, minutes, points, rebounds, assists, grey rows with the reason for games he missed, and his averages last.
- RK-44 — Next game, and who missed the last one, on team and player pages (v0.25.0)
  On a wide screen the right side of a team's page and of a player's page shows when the team plays next (day and time in your own time zone, opponent, home or away, B2B mark) and who sat out its last game, with the box score's reason.
- RK-42 — Team page, wide screens: a "Last game" card and a player's last 5 games on the right (v0.24.0)
  On a wide screen the right side of a team's page shows its last game (score, who finished the 4th, who did not play and why), and pointing at a player shows his last 5 games as small rotation rows; click his row to keep him there.
- RK-40 — A private site and a public site from the same code (v0.23.1)
  rotationkit.vercel.app is now your own copy: it says "Private copy" at the bottom and has the calendarkit and box score links; the copy for everyone is not live yet.
- RK-41 — Box score buttons (Hoops Junkie), on the private site only (v0.23.0)
  On your own copy, every played game has a small "Box score ↗" button (just "↗" in lists on a phone) that opens its Hoops Junkie box score in a new tab; the blue dates still open the rotation page.
- A private copy and a copy for everyone, from the same code (v0.22.0)
  Nothing new on screen yet for visitors: your own copy says "Private copy" at the bottom and keeps the calendarkit link on a game; the copy for everyone has neither (RK-40 waits for one Vercel setting).
- RK-39 — Player page: his line for each game, and his averages for the games shown (v0.21.0)
  Every game in a player's list now shows his points, rebounds and assists next to his minutes, and the line under the list gives his averages over exactly the games you picked ("Averages over 4 games played: 36:40 min · 22.0 pts · 6.5 reb · 10.0 ast").
- RK-38 — Short stints show their time too (v0.20.0)
  On a player's page a stint too short to hold its minutes now shows them right next to its bar (or just above it when both sides are taken), like the 1:12 in Stephon Castle's Nov 23 game at Sacramento.
- RK-37 — Pages start at the left, and the games squares get their own place (v0.19.0)
  On a computer every page now starts at the left edge, and on a team's page the little games squares sit in their own space right of the chart (one line each on a wide screen), never on top of the 4th quarter.
- RK-36 — Copy as image, for the whiteboard (v0.18.0)
  A small copy button at the top right of a game's chart (both teams, and each team), the 4th quarter chart, a player's chart and each Home game card puts a sharp picture with its title line on the clipboard, ready to paste on the gauntlet.
- RK-35 — "Today" button on the day picker (v0.17.0)
  Home's day picker has a "Today" button after ▶: one click opens today's games, or the latest day with games when there are none today; it lights up when you are already there.
- RK-34 — New page: stars who rest in the middle of the 4th and come back to close (v0.16.0)
  Leaders › "4th quarter: rest and return" lists the main players who start the 4th, sit for a few minutes and come back to finish close games ("9 of 14 close games", when they usually sit and come back); tap a row for those games, and the player page has the same line.
- Team logos keep their place while they load (v0.15.2)
  A team logo that is still loading, or never loads, now always takes the same small square, so the game's title line never jumps.

### Internal
- Heat map: with a long name column at 1,280 px the strips get a little narrower so strips and squares still fit (v0.21.2)
- Team page rows no longer jump once the chart has measured itself; two tests follow the new layout (v0.21.1)
- The workflow check in the unit tests also passes on a Windows checkout (CRLF line endings) (v0.21.0)
- GitHub Checks use the same default font (Inter) as the sessions that write the tests (v0.15.2)

## 2026-12-15
- Team logos that fail to load no longer push the page around (v0.15.1)
  When a team logo can't load, a small square in the team's colour now takes exactly the logo's place, so the game title no longer jumps onto two lines and Home on a phone no longer scrolls sideways.
- RK-33 — With or without several players at once (v0.15.0)
  Under "With…" or "Without…" on Averages and the player page you can now pick several team-mates (a second click takes one out), and the line says it in full: "Without F. Wagner, Black · 15 games".
- RK-32 — Desktop: the two narrow tables use the empty half of the screen (v0.14.0)
  On a computer (1280 px and wider) the "Full 4th quarters" list runs in two columns, and next to the Closers table you see the close games it counts, each opening that game's 4th quarter.
- RK-31 — "When he sits" in plain words, one box per quarter (v0.14.0)
  The long line of codes for when a player rests is now four small boxes, Q1 to Q4, like "sits 2:50" or "in 8:10"; hover or tap one for the full sentence ("In 21 of 24 games he first sat down with about 2:50 left in the 1st quarter.").
- RK-30 — Player page starts with the player (v0.14.0)
  A player's page now opens with his photo, his name in big letters and his team (logo + name) at the very top, and on a phone a bar's number is only drawn when it fits inside the bar.
- RK-29 — Names and dates look the same everywhere (v0.13.0)
  On Averages every chart and table shows a player the same way (photo + full name on a computer, photo + last name on a phone), and dates always read like "Dec 12" or "Dec 12, 2026"; Home's date box says "Sat · Dec 12, 2026" in every browser.
- RK-28 — No cut text anywhere (v0.13.0)
  Nothing on the site ends in "…" any more: long player names, a game's tags on the player page and the path at the top are shown whole (on a phone they wrap or the path drops its first parts).
- RK-27 — Phone: the game's title line is tidy (v0.12.0)
  On a phone the line under the two teams and the score starts with the date (no stray "·"), and both team logos are drawn in the same small square.
- RK-26 — Tag explanations in the games list move behind the "?" (v0.12.0)
  Above a team's games list and on Home, the lines that explain the tags are now one small "? What do the tags mean" (or "marks") that opens them, with a link to the help page.
- RK-25 — Games list: one line per game, every tag in its own place, nothing cut (v0.12.0)
  In a team's list of games every row is one line of the same height, each kind of tag has its own column so they line up, dates read "Oct 21", and nothing is cut with "…" (on a phone: the tags sit on a second line).
- RK-20 — A real start page (v0.11.0)
  Opening the site now always shows Home: one line on what the site is, a big "Find a player or team" box, "Jump back in" with your last team and player, all 30 teams, then the latest games (the menu's "By day" is now "Home", first in the menu).
- RK-24 — The chart comes first: filters, legends and settings fold away (v0.10.0)
  On a phone the chart starts on the first screen: Averages' filters fold into one line like "Season · All games · Any rest" with "Change", the color keys open from a "?", and the game chart's switches sit in one "⚙ Settings" button (on a computer too, where the keys now sit under the chart).
- RK-23 — Row labels say what they are: SEASON and VIEW (v0.10.0)
  The small labels at the top of each page now read "SEASON" and "VIEW" instead of "WHAT" and "HOW".
- RK-22 — One team picker: a button that opens all 30 teams by division (v0.10.0)
  Games, Averages and Leaders have one team button instead of the sideways-scrolling strip; it opens all 30 teams by division, and you can type "bos" or "celtics" and press Enter.
- RK-21 — Missed games are shown, never hidden inside an average (v0.9.0)
  On Averages and the player page each player has one small square per game (green = played, empty = did not play, red cross = out), a tag like "out last 2" or "back 1 game" by his name, and the player page lists the games he was out.
- RK-19 — Stretch pop-up: green squares for wins, red for losses (v0.8.0)
  In the little window of a team's busy stretch, a game already played is green if the team won and red if it lost; games to come stay purple.
- RK-18 — Games list: newest game on top (v0.8.0)
  A team's list of games starts with its latest game and goes back to the opener; the next 3 games to come sit just above it, dimmed.
- RK-17 — Team logos in the leaders tables (v0.8.0)
  The Team column of By day's leaders, Leaders and Full Q4 shows the team's logo next to its three letters instead of a small colour block.
### Internal
- CI fix: a little less space above Averages' chart on a phone, so the RK-24 check (first row by 400 px) also passes on GitHub's runner, whose fonts sit 15 px lower
- GitHub Checks green again: two tests no longer assume one font's text widths; `RK_CHROMIUM` runs CI's browser locally (v0.15.1)

## 2026-11-24
### Internal
- docs: new "Blocked" rule in CLAUDE.md: a Blocked line that only waits for other items unblocks itself at the next build; a question needs a "?" and still waits for the owner

## 2026-11-22
- RK-14 — Links that preview: one real page per game, player and team (v0.7.0)
  Addresses are now plain paths like /game/<id> (old links still open the same page); a pasted link to a game shows its teams, score and date, a player or team link shows the name, and a sitemap lets Google find every page.
- RK-13 — Play-in, playoffs and the NBA Cup final (v0.7.0)
  Last season's 6 play-in games, 85 playoff games and the Cup final are in, tagged PLAY-IN / PLAYOFFS / CUP FINAL; averages stay regular season unless you pick the new "Postseason" chip, and every "based on N games" says which set it is.
- RK-16 — Show the site as "Hoop Rotations" (placeholder name) (v0.6.0)
  The header, tab titles, footer, help page and link previews all say "Hoop Rotations"; the address stays rotationkit.vercel.app.
- RK-15 — Remove the hoopsjunkie links (v0.6.0)
  No link to hoopsjunkie is left; in the schedule pop-up a played game's square opens its rotation page here, and a game not played yet is a plain square.
- RK-12 — Games show up the same night (v0.6.0)
  The data update now also runs every hour from 01:00 to 08:00 UTC, so a game appears about an hour after it ends; the 11:00 UTC run re-downloads the night's games to pick up late corrections.
- RK-11 — "Report a problem" link (v0.6.0)
  A "Report a problem" link in the footer and next to every "⚠ Data note" opens the Tally form in a new tab with the page's address passed along.
- RK-10 — Footer: unofficial-site notice and data source (v0.6.0)
  Every page ends with a small footer: unofficial fan site, not affiliated with the NBA, data from NBA.com, and a link to "How to read this".
- RK-9 — Front door for new visitors (v0.6.0)
  A first-time visitor lands on last night's games; a new "How to read this" page explains every bar, color, tag and number, a small "?" next to each term opens its part, and shared links show the site's name, description and a preview image.

### Internal
- Team chips keep their size when a logo cannot load (the strip shifted on GitHub's machines); the image-source test no longer needs cdn.nba.com to answer
- New-tab browser test waits for the tab's real address (it failed on GitHub only)
- Fix right after v0.7.0 went live: a direct load or reload of Leaders, By day, Full Q4, the help page or a 4th-quarter view answered "not found"; each now has its own file (v0.7.1)
- 4th-quarter screen: the side panel re-measures when the page above it changes (it could end up taller than the window)
- By day cards and game titles keep their height while data or a logo loads (no jump on a direct page load); Checks retry a failed browser test once on GitHub (timing tests are noisy there)
- Chart cursor check (unit test) runs on games without data notes, like the other chart checks; averages tests count regular-season games only
- Schedule pop-up loads its data only when opened (the games list stays fast)

## 2026-11-20
- RK-8 — Shared layout: pinned header menu, chips instead of dropdowns (v0.5.0)
  A header that stays at the top of every page (back / forward, a breadcrumb whose parts jump to their neighbours, "Go anywhere" on Ctrl+K for players, teams and places) over four places (Games · By day · Averages · Leaders); under it season and team chips and a How switch (Whole game | 4th quarter, Minutes & points | Full 4th quarters) replace every dropdown, and old links still open the same pages.

## 2026-11-19
- RK-7 — Usage rate (USG%) (v0.4.0)
  A USG% column in Averages (click to sort), Leaders (also "Rank by USG%"), the player page's game log and the single-game table; older games fill in once the one-off GitHub backfill has run.
- RK-4 — Phone-usable site (v0.3.0)
  On a phone the game comes first (games list behind "☰ Games"), nothing scrolls sideways, and taps replace hover on the chart and on every tooltip.
- RK-5 — Per-quarter minutes inside stints that cross a quarter break (v0.3.0)
  On the player page a stint across a quarter break shows each quarter's minutes ("6:54 │ 12:00") with a notch at the break, and the readout gives the split.
- RK-6 — Team roster on the player page (v0.3.0)
  A roster panel on the left of the player page links to every teammate (filters kept) and to the team.

## 2026-11-16
- Games list columns fit any system font (v0.2.2)
  Score and rest days no longer get cut off on machines whose font is wider (Windows, Linux).
- Games list drags down to date, game and W/L only (v0.2.1)
  The list now shrinks to just date, game and W/L (about 334 px); badges and rest days hide when they no longer fit.
- RK-3 — Merged schedule-density badges (match calendarkit) (v0.2.0)
  Overlapping 3-in-4 sets now show as one chip like calendarkit's ("4in6 · 2nd"), with its hover pop-up showing the stretch day by day.
- RK-2 — Resizable games panel, no horizontal scroll (v0.2.0)
  Drag the games list's right border to make it narrower (↔ or double-click restores it); the list never scrolls sideways.
- By day moved to the main menu (v0.1.1)
  By day is now its own tab in the header, next to Games; the By team | By day switch is gone.
- RK-1 — Games by day (slate view) (v0.1.0)
  Games tab has a By team | By day switch: one card per game of a day with each team's closers, full-Q4 marks and coach's-decision DNPs, the day's Q4 minutes leaders beside them, and previous / next game on the game page; Full Q4 keeps only its season leaderboard.

### Internal
- Games list width measurement made stable (no ellipsis on measured cells; widths only grow for the same rows): Checks red on v0.2.2
- Schedule data: tip-off times (`tip`) added to schedule.json from the feed
- Player search e2e: compare names accent-insensitively (the Nov 14 box score spells Jokić without the accent)
- Workflow: commit straight to main, no pull requests; Checks run after every push to main; local e2e uses the session's Chromium

## 2026-11-15
- Open a player's page by name: #/player?name=<full name>

## 2026-11-14
- DNP labels by reason; player name on the readout line
- Game page: compact view for both teams, selected team first, HOME/AWAY tags
- TV / NBA Cup tags and points per stint
- Full Q4 tab: who played the whole regulation 4th quarter
- One request per team-season: team bundles generated at build time
- Across games: clickable upcoming games, Closers table, Game-by-game view
- Game chart: score margin strip (Games + Q4) and the 'Usual' overlay
- Player search in the header and clickable player/team names everywhere
- PR checks: run on ubuntu-24.04 (Playwright 1.56 has no browser build for 26.04)
- Housekeeping: desktop-only tests, PR checks workflow, daily update tests new games only, trimmed PROJECT.md

## 2026-11-07
- Fix daily update failing at npm test: cursorInfo rebuilt all lineup segments per call

## 2026-11-05
- Small fixes: data warning on the Q4 tab; Averages "vs" uses the team picker
- Fix: Averages tooltips appeared far from the pointer
- Game list: the next 3 scheduled games under the played ones (dimmed, with schedule tags, not openable)
- Leaders: "Hide garbage time" (on by default), with the rule spelled out
- Logo: stint-bars favicon, touch icon and header logo
- Leaders tab: most 4th-quarter / second-half minutes and points per game (last 5, last 10, season)
- Data: points per period for every player (ptsQ), from the play-by-play
- CLAUDE.md: standing rules (always merge your own PR once tests pass)
- Q4 tab: "Every change" paragraph — every Q4/OT lineup change in words, linked to the chart
- Let Claude merge this repo's pull requests when asked (permission rule)
- PROJECT.md: status
- Team picker: port calendarkit's picker (logo + name, grid by conference/division, keyboard) and remove the team dropdown
- Score line: icon links to the game on hoopsjunkie and in calendarkit (new tab)
- Q4 tab: 4th quarter + OT of the selected game, both teams on one shared axis, fitted to the window
- Hover readout invariants skip games with data-quality notes (same rule as PR #3's chart invariants)
- Stale-data warning: every daily run records its outcome; the app shows a banner when it failed or is >36 h old

## 2026-11-04
- Chart invariants skip games with data-quality notes (they show a warning)
- Daily update: failing checks no longer block every other game

## 2026-10-23
- Game chart hover readout: both lineups at the hovered moment, fouls, stint line; configurable
- PROJECT.md: bring the status section up to date
- Main screen: always-visible game list sidebar (game log layout) replaces the dropdown
- Daily update: commit schedule changes even without new games
- Main screen is now a team's game: team + game picker + game chart; Averages becomes a tab
- Schedule tags: B2B 1/2, 3-in-4 position (all sets), rest days, on Eastern dates
- Desktop only from now on: @desktop-tagged tests skip the phone project
- Team page: draw every stint for a 1-game window; Rarely used group in the heat map too
- Team page: rarely-used group and no pattern bars under 1:00
- Team page: typical stints in the game-chart design, numbers inside bars
- Team pattern + player views restyled to match the rotation chart
- Game chart restyled to match the fantasyteamadvice.com rotation chart (with our improvements)
- Rest filter: back-to-back / rested from the season schedule, in the filter chain with based-on-N; docs
- Minutes trend in the player view: per-game minutes line, dashed average, DNP and garbage-time marks
- "When does he sit?": median first sub-out / entry per quarter (>= 3 games), team table + player header
- Daily update: probe timing, actions v5
- Daily update: CDN reachability probe step (schedule + latest game's box score and play-by-play)
- Daily data update: GitHub Actions workflow (11:00 UTC + manual), incremental from committed data, no commit on failure
- Fixes: Q4/OT caution at 4 fouls; fouls always count (blowout filter hides minutes only); short names on phone DNP rows
- Single-game chart redesign: always-visible durations, numbered foul ticks, foul trouble, lineup cursor, quarter tables
- Game chart domain: foul types/periods + score timeline in data; foul trouble, quarters, lineups, cursor, badge, label layout
- PROJECT.md: note Vercel connection (triggers first preview build)
- Deep link ?game=<gameId>: open the game chart or say clearly that data isn't available
- Extract NBA schedule feed code into self-contained src/shared/nba-schedule
- Step 5 (milestone 2): readability fixes, striped blowout-only legend, phone name column, docs
- Step 5 (milestone 1): UI — team pattern, player drill-down, single-game chart; vercel.json; Playwright e2e
- Step 4: pattern engine (on-court probability, windows, venue, blowout, with/without) + data-quality notes
- Full 2025-26 season via CDN (Path B): 1230 games normalized, 1226 pass all checks
- Data snapshot: 2026-27 re-normalized with Path B fixes; partial 2025-26 (fetch in progress)
- Path B fixes from 2025-26 data: event-exact stint boundaries, zero-length stints, FT-to-foul matching
- Path B: rebuild stints from CDN play-by-play; gamerotation becomes optional cross-check
- Inactive players from box score (with reasons) or roster list; refresh recent box scores
- Steps 2-3: normalize games to compact JSON, validation checks and fixtures
- Step 1: incremental season/game fetch scripts with raw cache
- Step 0: connectivity probe for NBA data endpoints

## 2026-10-22
- Initial commit
