# rotationkit

NBA rotation research tool: when each player is on court, how consistent that is, how it changes when a teammate is
out. Static Vite + React 19 + TypeScript (strict) app on Vercel reading committed JSON; Vitest + Playwright; Node/tsx
scripts fetch and normalize the data. Production: **https://rotationkit.vercel.app** (deploys `main`). Visitors see the site as
**Hoop Rotations** (RK-16, a placeholder: name, description, address and the report form live in `src/app/site.ts` only). Desktop and phone (RK-4), dark theme only. **Two sites, one codebase** (RK-40): `IS_PRIVATE` in `src/app/site.ts` (true only for the build setting `VITE_SITE=private`, fixed at build time via vite.config `define`) decides every owner-only thing; public is the default; `SITES.md` lists what differs; RK-41: "Box score ↗" (`BoxScoreButton` in `GameLinks.tsx`, address `boxScoreUrl` in `app/gameLinks.ts`: hoopsjunkie.io/games/<ET date>/<away>-vs-<home>) on every played game, private only, never the row's click; `npm run build` fails if the public files contain "hoopsjunkie" (`scripts/check-public-bundle.ts`). History, incidents and old validation tables: `docs/DECISIONS.md` (not required reading).

## Data
- **Sources**: cdn.nba.com schedule, box score and play-by-play (required); stats.nba.com `gamerotation` (stint
  cross-check) and `boxscoresummaryv3` (roster incl. inactive players) are optional (`--cdn-only` skips them).
- **Stints** rebuilt from play-by-play (`src/domain/stintsPbp.ts`): period starters = first involvement before any "sub
  in"; subs replayed in log order; every resolution or problem goes to `Game.stintNotes`. = gamerotation where both exist.
- **+/-** per stint from the play-by-play score; same-second FTs follow the foul they belong to. **PF** = personal +
  offensive fouls (technicals excluded). Points per period (`ptsQ`) and garbage-time points (`ptsGT`) from made shots.
  **Points per stint** (`ptsS`, parallel to `stints`; `Game.stintPts` marks files that have them): same events, each in
  the scorer's stint by log order, else the one ending (then starting) at that clock — FTs after a same-clock sub
  (`stintIndexFor`). Older files lack them until `scripts/backfill-stint-points.ts [--fetch]` (only when stints match).
- **USG%** (`src/domain/usage.ts`): FGA / FTA / TOV per player and team from the box score (`Game.usg` marks files with
  them; absent = 0); `100 × plays × (team MIN/5) / (MIN × team plays)`, plays = FGA + 0.44·FTA + TOV; several games =
  minutes-weighted; whole games only. Older files: `scripts/backfill-usage.ts --fetch` (GitHub: `backfill-usage.yml`).
- **TV / Cup / tip** (`tv`, `cup` on `schedule.json` and `index.json`; `tip` = `gameDateTimeUTC` on `schedule.json`,
  absent while TBD): only for seasons whose feed is cached (none for 2025-26).
- **Inactive / DNP** (`Game.inactive`, `inactiveSource`): box-score list with reasons (2025-26), else the
  `boxscoresummaryv3` roster (2026-27, no reasons), else `null` → the appearance rule (estimate, marked *estimated*):
  with team T from his first to his last appearance for T, and after it until he appears for another team.
- **Files** (`data/`, committed): `seasons.json`; per season `index.json` (one entry per game, with team ids),
  `games/<id>.json` (compact game, `src/domain/types.ts`; ~7 KB), `appearances.json` (player → [game, team] for the
  with/without rule), `quarters.json` (per-period minutes/points for Leaders), `schedule.json` (every scheduled game,
  for upcoming games, rest days and deep links), `validation.json`; `known-issues.json`, `update-status.json`.
  All times are seconds since tip-off (OT included); every stint lies in one period.
- **Generated at build time, never committed** (`scripts/lib/generated.ts` → `dist/data/`, served by the Vite plugin in
  dev): `<season>/q4rest.json` (RK-34), `<season>/players.json` = `[id, name, teams]` per box-score player, teams by last appearance (latest last), for the
  search; `<season>/teams/<TEAM>.json` = that team's game files in index order, so `loadTeamGames` (Averages, player
  page, Usual) is ONE request per team-season (~0.2 MB compressed). Single-game screens load `games/<id>.json`.
- **Counts**: 2025-26 complete (1,230 regular-season games + 6 play-in, 85 playoff, the Cup final); 2026-27 grows daily (174 games through 2026-11-12). A few games fail a
  check because the box score is wrong; they keep their data, are `flagged` in the index and show a "⚠ Data note".

## Pattern engine (`src/domain/patterns.ts`, settings in `src/domain/config.ts`)
- **Blowout rule** (`PATTERN_CONFIG.blowout`, one place): Q4/OT, under 6:00 left in the period, margin ≥ 20; on by default (that time leaves both counts).
- **Game sets** (RK-13, `src/domain/gameSet.ts`, kind = id prefix): regular season (002) | postseason = play-in (005) + playoffs (004); the Cup final (006) is in neither. Every average (Averages, player page, Leaders,
  Full Q4, Closers, Usual, USG%) counts ONE set: regular by default, `gs=post` via the "Regular season | Postseason" chip (shown when the season has postseason games); labels always name the set. Tags PLAY-IN / PLAYOFFS / CUP FINAL (+ the feed's label). Past seasons: `scripts/backfill-postseason.ts` (GitHub: `backfill-postseason.yml`).
- **Selection order**: season → team → home/away → rest → with/without → last N ("last 10 without X" = the 10 latest
  games X missed). Seasons never mix (season from the game id). The UI always says "based on N games".
- **With/without** (RK-33: one or more team-mates, `p=A,B&m=…`; old `p=A` links still work): "with" = every picked one played; "without" = every one inactive or DNP while with the team; a game where one is not with the team is in neither; no pick yet = all games.
- **Buckets** of 30 s (`onCourt` share, `onAtMid`), `typicalStints` (stretches on court in ≥ 50% of eligible games;
  regulation only), `teamPatternRows` (rows + "Rarely used" under 1/3 of games), `sitPattern` (median first sub-out
  / entry per quarter, shown when seen in ≥ 3 games). **Rest** (`src/domain/rest.ts`): B2B / rested from `schedule.json`.

## App (`src/App.tsx`, `src/components/`, `src/app/`)
**No cut text** (RK-28): nothing ends in "…" (no `text-overflow: ellipsis` anywhere; `e2e/nocut.spec.ts` + phone guard every route): long text wraps, and on a computer the name column of the game chart and Averages' charts is as wide as the page's longest name (`app/nameWidth.ts`). Home cards share rows across both teams (CSS subgrid); player page rows show every tag (phone: second line). **Same names, same dates** (RK-29): a player in a chart or table = photo + full name on a computer, photo + last name on a phone (`PlayerName.tsx`; Averages' tabs and tables, the game's quarter table); dates only from `app/labels.ts`: `shortDate` "Dec 12", `longDate` "Dec 12, 2026", `dayLabel` "Sat · Dec 12, 2026" (Home's date box: a button in these words over the browser's date field, which it opens), never numbers or the browser's language.
State lives in the URL as a real path + query (RK-14, `src/app/route.ts`: link clicks are caught, no page load; old `/#/…` links are rewritten to the path form), so every view is linkable and the back button works.
- **Real pages** (RK-14): the build writes one HTML file per game, player-team and team (`scripts/lib/pages.ts` → `dist/game/<id>.html`, `player/<TEAM>/<id>.html`, `team/<TEAM>.html`: index.html with that page's title, description, Open Graph / Twitter tags), plus a file for every other address (`q4/<id>.html`, `leaders.html`, `games.html`, `fullq4.html`, `help.html`, `team.html`, `player.html`) and `404.html` = the app, so a reload never needs a host rule; `sitemap.xml`, `robots.txt`; Vercel `cleanUrls` (`vercel.json`).
- **Layout** (RK-37: every page starts at the left, `.page` / footer never centred; RK-8, backlogkit's NAV_PATTERN.md, footykit FK-65's look): pinned **header** (`Header.tsx`, `app/nav.ts`; 92 px, phone 100):
  logo, ← → (own history, `pageHistory.ts`), breadcrumb (each part lists its siblings), **Go anywhere** (`GoAnywhere.tsx`; button,
  "/", Ctrl+K: places, teams ("bos"), then 8 players, accent-insensitive, initials, empty = last 5 `rk.recent`), places **Home · Games
  · Averages · Leaders · How to read this** (Q4 / Full Q4 = View of Games / Leaders). **Page rows** (`PageRows.tsx`, labels SEASON / VIEW / TEAM, RK-23): season chips, View switch, and the **team picker** (RK-22, `TeamPicker.tsx`; Games, Averages TEAM vs VERSUS on one line, Leaders): a button with logo + full name opens `TeamPanel` = 30 teams by division (`data/teams.ts`), East | West (phone: full screen, stacked); typing narrows ("bos", "celtics"), Enter = first, Esc / outside closes, arrows move.
- **Home** (RK-20): the bare address opens Home for everyone (`/`, `/?date=&s=&nb=1`; the old By day address `/games?view=day&date=…` opens the same page); the logo and site name link to it. `rk.team` = the last team gone to (an address with a team opened or pushed, never a URL fix-up: `route.ts`, `noteTeam`).
  **How to read this** (`/help?sec=<part>`, `HelpView.tsx`, `app/help.ts`): ten parts in plain words, rule sentences generated from the settings (`PATTERN_CONFIG.blowout`, `FOUL_TROUBLE`, `USUAL`,
  `FULL_Q4_SECONDS`), a real example from the latest game; a small **"?"** (`HelpLink.tsx`) next to each term on every screen opens its part. **Footer** (`Footer.tsx`, every page; inside the window on Q4):
  unofficial-site notice, data source, How to read this, "Private copy" (private build only), **Report a problem** (also next to every "⚠ Data note"): the Tally form `REPORT_FORM_URL?page=<this page's address>`, new tab; no form set = no link.
  Tab titles name the page (`app/title.ts`). `index.html` gets title, description, Open Graph / Twitter tags at build time (`scripts/lib/head.ts`); preview image `public/og.png` (`scripts/make-og-image.ts`).
- **Name links** (`Links.tsx`: `PlayerLink`, `TeamLink`; `src/app/links.ts`): every player / team name is a real `<a>`
  (his page / its Averages; that season, current filters, with/without only for its own team); a click never reaches the
  row under it. **Every new name in a table, list or chart must use them.** Not linked: Q4 sentences, tooltips, chips. **Stale banner** (`StaleBanner.tsx`): when the last update failed or the last success is older than 36 h.
- **Games** (`/game/<id>?t=ORL&s=2026-27`; `/games?t=ORL` = that team's latest game): left, the game list
  (`GameList.tsx`): every finished game of the team, newest first (RK-18, `app/listOrder.ts`; ↑/↓ follow the rows as drawn, ◀ ▶ stay older / newer), date ("Oct 21", no year) | team | @/vs | opponent | W/L (⚠ on flagged games)
  | 4 tag columns (RK-25): B2B | stretch | TV / Cup / kind | rest (`scheduleTags.ts`), each as wide as its widest tag (2 of a kind side by side; empty slot stays empty); one line per row; opponent filter + "? What do the tags mean" (RK-26, `KeyQ` in `Legend.tsx`: hover / tap pop-up, link to help); collapsible;
  default width = all columns (measured, system font), ≤ 600 px (`LIST_MAX_WIDTH`); drag narrower only (`rk.listWidth`; ↔ / dbl-click = default): whole tag columns hide from the right, never "…".
  Phone: line one date, @/vs, opponent, score; line two the tags in the same columns (rows with no tag: one line). **3-in-4 chip** (list, header, By day) = calendarkit's merged stretch (port of
  7a1c7f7): chained overlapping sets, "4in6 · 2nd"; hover pop-up: one square per day, a game in our data links to its page here (that team first) and is green / red for this team's win / loss (RK-19, as calendarkit CK-78), others are plain;
  ↑/↓ moves; above the latest game the next 3 scheduled games (furthest first), dimmed: ↑/↓ and ◀ ▶ skip them; a click opens Averages in matchup mode
  (this team `vs=` that opponent, last 10, other filters kept); the opponent's name is still its team link. ◀ ▶ in the rows. Right: game header (score; both logos in one square box, `TeamCellLogo`, 30 px / phone 18 px; a wrapped date line drops its leading "·" (RK-27); game-type badge, TV / CUP tags (also in the list and player rows),
  garbage-time chip, calendarkit icon link (private only), both teams' schedule chips) and the **game chart** (RK-36 copy buttons, `CopyButton.tsx` + calendarkit's `copyAsImage.ts`: chart, each team, Q4 chart, player chart, Home cards; PNG ×4 on `--bg` with a title line, scroll boxes opened, the game day in calendarkit's `x-gauntlet-day` format; hidden when the browser can't copy pictures)
  (`GameChart.tsx`, layout in `src/domain/gameChart.ts`):
  - team order: the selected team (`t=`, else the remembered team, when it played) first, home or away; none →
    away first and no `t=` in the URL. Each team header has a HOME / AWAY tag and the score (Q4 view: same order/tags);
  - per team: one row per player (starters, divider, bench, then DNP/inactive rows with the reason on the row:
    `src/app/dnp.ts` from the source codes only — `*_COACH` "DNP – CD", injury / concussion "OUT – injury/illness",
    others neutral in words, no code = plain "DNP" / "Inactive"; + the source's detail), headshot, name,
    MIN, stints on a quarter timeline (≥ `CHART.minPxPerMinute`, scrolls inside its box), PF;
  - **⚙ Settings** (RK-24, `ReadoutMenu.tsx`, on the ◀ ▶ line; phone: a box under the header): Foul trouble colors, Usual, Compact, readout options; legend + hints (`Legend.tsx`): desktop one line each under the chart, phone behind the "?" by PLAYER (Averages: by the view switch);
  - **Compact (both teams)** toggle (localStorage `rk.compact`): `CHART_COMPACT` rows (no bottom label lane; a label with no room is left out), one shared axis, DNP rows folded into one clickable line per team; both
    teams fit 1920×1080 (e2e on the game with the most players);
  - stints labelled with their duration (inside when ≥ 2:00, else beside / another lane, never overlapping); numbered
    foul ticks (type, clock); per-quarter PF badges; foul-trouble colors (`FOUL_TROUBLE`, toggle); garbage time shaded;
  - hover: both lineups, score, fouls so far, the player's stint with its points (⚙ Settings, `rk.readout`,
    incl. "Points on the bars": "12:00 · 8p" inside bars long enough, off by default, also on the player page); click
    pins the lineup cursor (panel with both 5-man lineups and "on since");
  - **score margin strip** (`MarginStrip.tsx`, `src/domain/margin.ts`) above the timeline, on the bars' own axis:
    the stored `margin` timeline (time-sorted) as a step area, away lead above the zero line, home lead below,
    final margin in the label column; the lineup cursor crosses it;
  - **"Usual"** (⚙ Settings, on by default, localStorage `rk.usual`; `src/domain/usual.ts`, `USUAL` in config):
    a faint dashed outline behind each player's bars = `typicalStints` over his team's previous 10 games of the season
    (this game excluded, blowout rule on, regulation only); none under 3 games in that window. No pointer events, never
    moves bars/labels/ticks; hovering on an outline adds "usually on court here (7 of 10)";
  - below: minutes & fouls by quarter (sortable, with USG%) and the lineup list per team.
- **Home** (formerly By day; `DayView.tsx`, `src/domain/slate.ts`; from a game opened from Home the Home place returns to that day).
  Top (`HomeTop.tsx`): `SITE_TAGLINE` h1; "Find a player or team" (`HomeSearch` = Go anywhere inline); "Jump back in" (`rk.team` → its latest game, `rk.recent[0]`; hidden when neither); 30 teams (`TeamPanel inline`, pills; phone: "Pick a team (all 30)") → latest game. Then "Latest games" / "Games on <date>" and the day: `DateBar.tsx` (◀ ▶ / ← → = previous / next day with games, date box, "No games on X; showing Y", RK-35 "Today": today's US Eastern day if it has games, else the newest day with games up to today, `domain/today.ts`; "on" when shown, back on the first day it drops `date=`; default
  latest day with finished games). One "? What do the marks mean" (`KeyQ`) holds the Q4 / DNP – CD / B2B key. Cards in tip-time order (no tip → id order): score, TV / CUP, schedule chips; per team
  the 5 on court at the end of regulation ("Q4" mark = Full Q4 rule) and DNP – CD players only (`*_COACH`); games not in
  `index.json` dimmed with tip time, not clickable. A team's half → its game, that team first, `day=` (game page:
  "← previous game | next game →" keeping the side, "Back to <date>"). Panel: day's regulation Q4 minutes top 10 + ties
  (`quarters.json`); "No blowouts" (`nb=1`, Full Q4's rule) applies to it only.
- **Q4** (`/q4/<id>`, `Q4View.tsx`, `src/domain/q4.ts`): same game, Q4 + OT on one axis, both teams stacked; closers
  first; MIN, fouls entering Q4, Q4 fouls; a thinner margin strip (24 px) over Q4 + OT; rows shrink to fit the window
  (no scroll; border-box rows). Beside it "Every change" (`q4Story.ts`): each lineup change in words, linked to its moment.
- **Averages** (`/team/ORL?s=&w=&v=&rest=&b=&p=&m=&vs=`, `TeamView.tsx`): filters (phone, RK-24: folded into one line in words, "Change" opens them, a pick folds them; also player page) Last 5 / 10 / Season,
  All / Home / Away, rest, "Hide blowout time", With… / Without… a player; "based on N games" label; a note offers the
  previous season under 5 games. **Typical stints** (`PatternChart.tsx`), **Heat map** or **Game by game**
  (`GameByGame.tsx`, `src/domain/gameByGame.ts`: per player, one thin strip per game of his actual regulation stints in
  the selection's last 5 games, newest on top, date + opponent; a missed game = empty strip with the DNP / inactive
  reason or "Not with the team"; click → that game), same player order and shared "Rarely used" group; "Minutes &
  fouls per game" table (sortable by MIN / USG% / PF) with "First change (usual clock)" = 4 boxes Q1–Q4 (RK-31, `sitCells`, `SitCells.tsx`: "sits 2:50" / "in 8:10" in time order, "—" = none; hover / tap = "In 21 of 24 games he first sat down with about 2:50 left in the 1st quarter."; a key line with real examples under it); **Closers** table (`src/domain/closers.ts`): over the selection's
  close games (`CLOSE_GAME` in config: margin ≤ 5 at some point in the last 5:00 of Q4 or in OT), per player close
  games played, times on court at the final buzzer (the Q4 view's closer), share, average Q4+OT minutes; sorted by
  times closed; "based on N close games"; at 1280 px and wider (RK-32, `useWide`) the close games themselves sit beside it, newest first (date, opponent, score, W / L; links to `/q4/<id>`). Matchup mode `vs=` stacks the opponent. **Missed games** (RK-21, `domain/missedGames.ts`, `GameSquares.tsx`): in all three tabs the "Games" column = one square per game of the selection, newest first (filled played · hollow did not play · crossed out · dim not with the team); RK-37 (`domain/chartLayout.ts`): on a computer the page is full width, the chart keeps its old-1,200 px-page width and the squares sit 12 px after it, as many per line as fit (one line from ~1,500 px), never pinned over the bars; phone: 5 per line, pinned right as before; hover / tap: date, opponent, what happened; click (touch: second tap) opens the game. Under the name: "out last N" (missed the team's latest N games of the season; words "out" / "did not play" only, never a reason) or "back N games" (≤ `MISSED_TAG.backMaxGames` games back after missing ≥ 2); legend: "bars: games played only". **Right column** (RK-42, `domain/sideColumn.ts`, `SideColumn.tsx`; the page's own team only, not the matchup's): drawn when the block has ≥ 360 px (`SIDE.minFree`) beside the chart (RK-37's width, `chartLayout`) and its squares on one line; never at 1,280 px or on a phone; sticky. RK-44 "Next game" box on top (`domain/nextGame.ts`, `NextGameBox`): the first game of `schedule.json` from today (US Eastern) on that is not final and not in our data (day + time in the visitor's time zone, `localDay` / `localTime`; opponent, home / away, B2B chips; none = "No next game in the schedule yet."), then "Missed the last game:" = the latest game's DNP / inactive list with reasons (never an injury report: says so). Then the "Last game" card (latest game of the page's season, other filters ignored: date, home / away, opponent, W / L score, the five on court at the end of the 4th, who did not play with the game page's DNP words; click opens it), then "Last 5 games" of the row pointed at (his last 5 games played for the team, newest first, small `StintBars` rows without foul ticks; click a row pins, click again / Esc lets go; a small row opens its game).
- **Player page** (`/player/ORL/<id>?…`, `PlayerView.tsx`): one row per game with actual stints, MIN and the box score's PTS / REB / AST (RK-39; phone: "16 pts · 5 reb · 7 ast" under the row; under the list "Averages over N games played", `domain/playerLine.ts`, games he played only) (a "Q4" marker on
  games he played the full 4th; "Full Q4s: X of Y games" over the selection's games he played), minutes trend,
  the same 4 "First change" boxes, game log (USG% per game and on the average row), games missed (DNP rows and the missed list use the same DNP labels); RK-21: squares line over the rows, name tag, a thin "Did not play · out" row per selected game he was out. Click a game → that
  game. The page starts with the player (RK-30, above the season row and filters): photo, full name = the page's h1,
  team logo + full name (its Averages), and for a player with several teams in the season (season-wide `appearances.json`, `teamsOf`) a switch between them; the readout line keeps only the readout. A bar label is drawn inside only when its measured text fits (canvas, the bars' font); else (RK-38, `outsideLabels` in `domain/stints.ts`) a bar or quarter part of 0:20+ gets it right of the bar, else left, else just above in small type (row grows 12 px), never overlapping; under 0:20 or no room: tap / hover only. A stint across a quarter / OT break:
  one bar, a notch + a shade per quarter, each part labelled ("6:54 │ 12:00", pts after the last; too narrow → none; none
  fits → total), readout "18:54 — Q2 6:54, Q3 12:00" (`domain/stints.ts`; the game chart readout adds "in a row: …").
  **Big bars** (RK-45, private site only, `.big-bars`, `StintBars big`): no right column and no game table, the content takes the whole width; bars 46 px tall (22 before), all minutes on them 14 px (phone: the same tall rows, text as before); "Average · N games played: …" right above the bars (computer); "Next game" lies right of the name (`.pl-top`, same widths as the public right column). **Busy marks** (RK-46, private only, `RowMarks`): every game row, also the "Did not play" ones, has the team list's `ScheduleChips` (B2B 1 / 2, merged stretch, rest only when long: "2d+", `rest="long"`) between the box-score button and the badges, in a column of one width for all rows (CSS subgrid, ≥ 150 px; empty when no mark); phone: under the date, a tap on a chip reads it and does not open the game; "?" by "Game" opens the help. **Right column** (public site; RK-44, `playerSideWidth`): content keeps 1,348 px (`.pl-body`); with ≥ 360 px after it (never at 1,280 px or on a phone) the "Next game" box, then RK-43's game table (`PlayerGameTable`, `playerLogRows`: the selection's games newest first, date / opp / W-L / MIN / PTS / REB / AST, missed = grey row with the reason, RK-39 averages last; scrolls in its box, head stays), sticky. **Roster panel** (`RosterPanel.tsx`, `domain/roster.ts`), left: his latest team of the season (earlier ones as links),
  current roster by min/game, links keep the filters, him highlighted; phone: a "Roster" toggle on top.
- **Phone** (< 768 px, `src/app/phone.ts`): places as icons with labels under, breadcrumb = its latest parts that fit whole (earliest dropped first, last always shown, `useCrumbFit`); the game first, its list folded behind "☰ Games (N)" (in the
  page, no TM column / resize, folds after a pick); wide charts and tables scroll in their own box (name sticky); hover
  texts open on tap, close on a tap outside (`TapTips.tsx`, `useTapOutside`); chart: tap = cursor + readout, drag the handle.
- **Leaders** (`/leaders?…`, `LeadersView.tsx`, `src/domain/leaders.ts` on `quarters.json`): Q4 / second-half min and pts per game (last 5 / 10 / season, OT optional, garbage time hidden by default); scatter + table; `LEADER_MIN_GAMES`;
  USG% column / "Rank by USG%" (`sort=usg`; whole games, from `quarters.json`'s usage counts, minutes from stints).
- **Team cells** (RK-17, `TeamCellLogo` in `Headshot.tsx`): the Team column of By day's leaders, Leaders and Full Q4 = logo (18 px, alt = team name) + the three-letter team link; a logo that fails (cdn.nba.com refuses some networks, e.g. GitHub's runners) = the team's colour as a square in exactly the logo's box, same label, for every logo (`TeamLogo` too), so nothing moves or wraps.
- **Full Q4** (`/fullq4?s=&th=11&nb=1`, `FullQ4View.tsx`, `domain/fullQ4.ts`): whole regulation 4th on court (12:00; back-to-back stints count; OT never): season leaderboard (full Q4s, GP, %; at 1280 px and wider two columns side by side, ranks continuing, RK-32); "11:00+" (`th=11`); "Exclude blowouts" (`nb=1`). Per date: By day.
- **4th quarter: rest and return** (RK-34, `/q4rest?s=&lt=&all=1&sort=&flip=1&pl=TEAM-id`, `Q4RestView.tsx`, `domain/restReturn.ts`; third View of Leaders): a player's game counts when he is on court at 12:00 of the regulation 4th, leaves, comes back in it and is on court without a break for the last 2:00 (`RR`), in a close game (Closers' `CLOSE_GAME`); several rests: sits = first exit, back = the stretch that finishes, rest = all time off. Rows per player-team (only "main players" = his team's top 5 by minutes per game in the set; "Everyone" switch): games it happened / his close games, median sit / back clocks and rest; sortable; team picker, season, set. The picked row's games (newest first, → `/q4/<id>`) beside the table at 1280 px+, under it below; phone: last names, team under the name, no Team column. Data: generated `<season>/q4rest.json` (`buildRRFile`); the player page line "Rest and return in the 4th: X of Y close games" uses the same code on the team's games (`playerRR`) and links to his row.
- **Deep link** `/?game=<NBA gameId>` → that game (address becomes `/game/<id>`); unknown / future / not added → "Rotation data not available…" + the schedule (`DeepLink.tsx`).
- **Player by name** `/player?name=<full name>[&s=&w=…]` (`PlayerByName.tsx`, `domain/playerByName.ts`; for statmuse-builder): exact name, ignoring case, accents, `.'-`, Jr./Sr./II–IV; same name → latest appearance; team = his latest in `s=` / current / last season with data; then replace → `/player/<TEAM>/<id>`, params kept. None → "No rotation data for '<name>'".

## Testing
- `npm test` — Vitest: 12 raw fixture games (`tests/fixtures/`), domain logic, CI logic, and **whole-season sweeps** over every committed game (`WHOLE_DATA_TIMEOUT`, `tests/data.ts`; `RK_TEST_GAMES=id,id` limits them, for the data update).
- `npm run build && npm run e2e` — Playwright on the build (`vite preview`): **desktop** (1280 × 900, compact 1920 × 1080) and **phone** (Pixel 7 390 × 844 touch, `e2e/phone*.spec.ts`: no sideways scroll + screenshot per route, game first, swipe, taps). `e2e/nav.spec.ts` / `phone-nav.spec.ts`: NAV_PATTERN §6 (header, URL round-trips, < 100 ms clicks, layout shift, no `<select>`). No console errors; By day date 2025-11-10. `E2E_ALL_GAMES=1`: all games. `RK_CHROMIUM=<path>`: another Chromium (CI uses Playwright's 141, default font Inter as here: `.github/fonts/`). Shots → `screenshots/`. RK-40: `e2e/sites*.spec.ts` run on both builds; projects `private-desktop` / `private-phone` run them and `e2e/[phone-]private*.spec.ts` on the private build (`npm run build:private` → `dist-private/`, :4174, built by Playwright).
  `home.spec.ts` (+ phone): RK-20; `e2e/frontdoor.spec.ts` / `phone-frontdoor.spec.ts`: RK-9…16 (help, footer, report link, no old name, no outside game links); `postseason.spec.ts`, `pages.spec.ts` (+ phone): RK-13, RK-14; `missedgames.spec.ts` (+ phone): RK-21. **Checks** (`.github/workflows/pr.yml`, every push to `main`): `npm ci`, `npm test`, `npm run build`, `npm run e2e`. Work goes straight to `main` (no PRs); run the same locally before pushing.

## Data updates (`.github/workflows/data-update.yml` "Data update" → `scripts/ci-update.ts`)
- **Hourly 01:00–08:00 UTC** (RK-12; `--hourly`) and **11:00 UTC** (and manual): probe cdn.nba.com → `fetch-season --cdn-only --strict` (final games only: schedule status + box score
  `gameStatus 3`) → `normalize` → `validate-all` → `RK_TEST_GAMES=<ids> npm test` → commit `data/` to `main` ("data: N new games through YYYY-MM-DD") → redeploy.
  An hourly run with no new game and no schedule change stops after normalize and commits nothing. The 11:00 run always does every step, records itself in
  `data/update-status.json` (stale banner: 36 h) and downloads again (`--refetch`) the games added since the previous 11:00 run (`pending` in that file); a changed game is committed.
- A failing step commits **only** the status file ("data: update FAILED at <step>", `scripts/record-failure.ts`). A game failing a validate-all check is still committed with its warning;
  reviewed problems go to `data/known-issues.json`; data is never patched. `claude/**` pushes touching the pipeline: dry run.
- **By hand**: `npm run update-data` (fetch-season → normalize → validate-all; `-- --season 2025-26 --cdn-only` for a past season); one game: `npm run fetch-game -- <id> [--force] [--cdn-only]`. Cache: `cache/`. **Deploy** (Vercel): per push.
- **Open problems**: stats.nba.com is slow/flaky (optional). 2026-27 box scores have no inactive reasons, so DNP – CD is rare there. The appearance rule misjudges some fringe two-way / G-League players.
