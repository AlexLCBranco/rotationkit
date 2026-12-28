# Feature backlog — rotationkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are RK-1 and up: a new item takes the highest RK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; RK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

Dropped: RK-64 (2026-12-27, owner: his bets and whiteboard marks do not have to appear on Hoop Rotations too, so the site does not move to gauntlet-home.vercel.app/rotations), RK-65 (2026-12-27, owner: his bets and whiteboard marks do not have to appear on Hoop Rotations too, so the site does not move to gauntlet-home.vercel.app/rotations), RK-66 (2026-12-27, owner: his bets and whiteboard marks do not have to appear on Hoop Rotations too, so the site does not move to gauntlet-home.vercel.app/rotations), RK-67 (2026-12-27, owner: his bets and whiteboard marks do not have to appear on Hoop Rotations too, so the site does not move to gauntlet-home.vercel.app/rotations)

## Ready

From the owner's walk-through of how he uses Hoop Rotations (2026-12-27, Claude chat). His words are in quotes.
Every item of this walk-through (RK-50 to RK-57) is for the private site, by his word (2026-12-27): "its the same deal as the other websites if this ever goes live there will be a private version and a public version so go all out here this isnt a public version". The public site keeps what it has until he says otherwise.

The player page, from the same walk-through (owner, 2026-12-27, with pictures of Davion Mitchell's page on his 1900 px screen, where the first game row started two thirds of the way down). How he gets there: "the search player thing". What he looks for: "usually its about his second half and or 4th quarter rotation". Colours are not part of these items: "colors are whatever right now we figure that out later". Sketches were shown in Claude chat and are not in the repo: the words here are what was agreed, and the builder shows him the result.

"Going all out" on the private site (owner, 2026-12-27: asked for "a list where going all out would improve stuff", then "all ur suggestions are fine and fuck the prop lines"). Prop lines beside his minutes are not planned: paid odds data. Nothing here is for the public site.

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

From the owner's batch of 2026-12-28 (Claude chat).

### RK-69 — Compare: two players, or one player against himself
**In short:** A "Compare" button puts two sets of rotation bars one above the other: two players, two stretches of one player, or one game against his usual.
**Batch:** K
**Sites:** private only
**Why (owner, 2026-12-28):** "compare option on rotationkit". Asked what to compare: "2 players and same player two stretches / usual stretch to a game".
**What:**
1. Where: the player page. A "Compare" button in its filter bar opens a second half under the first, on the same clock scale (the quarters line up exactly), each half with its own small filter bar.
2. Three ways to fill the second half, one switch: **Another player** (the search box; same filters as the first half until changed), **Same player, another stretch** (his own second set of filters: Last 5 against Season, With X against Without X, Home against Away…), **One game against his usual** (pick one of his games: that game's bar on top, his usual pattern over the chosen filters under it).
3. Between the two halves, one line of differences in plain words, from numbers the page already has: minutes, and by quarter when he first sits and when he comes back ("Q4: usually sits at 7:10, that night played all 12").
4. The address holds the comparison, so it can be reopened; "Close compare" goes back to the page as it was.
5. Phone (390 px): the halves stack and nothing scrolls sideways.
**Chosen in Claude chat, not yet confirmed by the owner:** the line of differences (step 3); stacked rather than side by side, so the clocks line up.
**Tests:** unit: the differences line from two fixtures. e2e desktop and phone: each of the three ways shows two halves on one scale; the address reopens it.
**Estimate:** build ~120 min · suite ~6 min

## Held (needs the owner's "go"; never built from "build the backlog")

_(empty)_
