# Feature backlog — rotationkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are RK-1 and up: a new item takes the highest RK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; RK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

### RK-46 — Player page: back-to-back and 3-in-4 marks on each game
**In short:** On a player's page every game row shows whether the team was on a back-to-back or in 3 games in 4 nights.
**Batch:** A
**Sites:** private only
**Why (owner, 2026-12-23, on Brunson's games list):** "b2bs 3in4s and stuff like that should be displayed here".
**Read in the code (Claude chat):** the chips exist (`ScheduleChips`) and are on the team's game list, the day page and the game page. The player page's rows (`PlayerView.tsx`) show only the game's badge ("Competitive", TV) although the page already loads the team's rest data.
**What:** In each row of the player's games, between the box-score button and the "Competitive / Comfortable" badge, the same chips as the team's game list: B2B with its leg, the 3-in-4 (or longer) stretch with its game number, and long rest. Same colours and pop-ups. A column of fixed width, so the bars to the right stay lined up between rows; a row with no mark leaves the column empty. On the phone the chips go under the date. "Sites: private only" because the owner said nothing about the public site.
**Tests:** unit: the tags of a row from a fixture with a B2B second leg and a 3-in-4. e2e: a player's row on a known B2B shows the chip; the bars start at the same x on every row; phone width has no sideways scroll.
**Estimate:** build ~20–25 min · suite ~5 min

### RK-47 — A game that was played but is not loaded yet says so
**In short:** Wherever a played game is missing from the numbers, a line says "Game played, data not available yet".
**Batch:** B
**Sites:** private only
**Why (owner, 2026-12-24, on a player's page):** "if the game was played but the data just isnt on the website make sure to add a line everywhere where its relevant like 'game played data not available yet' or something".
**Read in the code (Claude chat):** a game on the schedule with no data is drawn as a dimmed "scheduled" row (`GameList.tsx`); `StaleBanner.tsx` speaks only when a run failed. Nothing tells a game that is over from one still to come, so "Missed the last game", "Next game", "based on N games" and the bars can silently be one game behind.
**What:** A game is "played, not loaded" when its start was more than 4 hours ago and it has no rotation data. Then: its row in a team's and a player's games list reads "<date> <opponent> · Game played, data not available yet" (not dimmed as upcoming, not openable); the player's and team's Averages line adds "1 played game not in these numbers yet"; "Next game" and "Missed the last game" boxes name the missing game instead of treating the one before it as the last; Home's and "Latest games" cards show the line in place of the score. It goes away by itself when the data arrives. "Sites: private only" because the owner said nothing about the public site.
**Tests:** unit: the rule on a fixture clock (3 h: still upcoming; 5 h and no data: played, not loaded). e2e with a saved schedule one game ahead of the data: the row, the Averages note and the "Next game" box.
**Estimate:** build ~35 min · suite ~5 min

### RK-48 — A widget kit for the whiteboard: player bars, one game's chart, a team's first changes
**In short:** Nothing changes on the site itself: it starts offering three of its views as live widgets that the gauntlet whiteboard can show instead of pasted screenshots.
**Batch:** C
**Sites:** private only
**Why (owner, 2026-12-24):** "there should be rotationkit widgets in the gauntlet somehow im currrently having to paste dead screenshots". Asked which views, he said "ok to all 3": a player's rotation bars over his last games, one game's rotation chart with both teams, and a team's "First change (usual clock)" boxes.
**Read in the code (Claude chat):** the three views exist as components (`PlayerView.tsx` with `Stints.tsx`, `GameChart.tsx` / `GameView.tsx`, the first-change boxes in `TeamView.tsx` / `PlayerView.tsx`); "Copy as image" (RK-36) is what he pastes today. The gauntlet loads calendarkit's Slate and bettracker's cards as kits at run time: a `manifest.json` = `{ api, version, js, css }`, the kit using the host page's React, every style under one class (gauntlet `src/slate/kit.ts`, `src/bets/betKit.ts`; bettracker `scripts/build-betkit.ts`). This site is not served under gauntlet-home, so its files are another origin for the whiteboard.
**What:** A kit ("rotakit") built with the site, by the same contract as bettracker's betkit: `manifest.json` with its own API number, one js and one css file whose names change with their content, React taken from the host (`globalThis.__rotakitHost`), every rule under `.rotakit`, and a size budget held by a test. It exports three components, each drawing with the site's own code so a redesign here reaches the whiteboard with this site's deploy:
1. `PlayerBars`: a player and a range (last 5, last 10, season; the page's home/away, rest and "hide blowout time" filters as options): his games as the rotation bars with minutes, points, rebounds and assists per game and the average line, as on his page.
2. `GameChart`: one game by its id: both teams' rotation chart with the score line, as on the game's page.
3. `FirstChange`: a team or a player and a range: the four quarter boxes ("sits 5:50 / in 4:20") with the sentence that explains them.
Hover and tap readouts work inside the widget as on the site, sized to the widget. A click on a name or a game opens that page on Hoop Rotations in a new tab. A game that was played but is not loaded says so (RK-47's line). The kit also gives the whiteboard what its pickers need: a player search, a team's list of played games, and the 30 teams. The kit files and the data files it reads answer the whiteboard's origin (https://gauntlet-home.vercel.app) with the header that lets another site read them, and no other origin; nothing is fetched until a widget is on a page. Private build only: the public build makes no kit and has none of these files (`IS_PRIVATE`), and `SITES.md` says so in the same commit.
**Tests:** unit: the manifest's shape, the size budget, each component drawn from a fixture and equal to the site's own view of the same data. e2e: a bare test page that loads the kit the way the whiteboard does and shows the three widgets with a hover readout; the public build has no kit folder; the header is there for the gauntlet's origin and absent for another.
**Estimate:** build ~120 min · suite ~10 min

## Held (needs the owner's "go"; never built from "build the backlog")

_(empty)_
