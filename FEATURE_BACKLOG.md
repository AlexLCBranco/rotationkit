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

### RK-68 — Tonight's game while it is played
**In short:** A game in progress shows each player's stretches on the floor so far, refreshed about once a minute while you have it open.
**Batch:** J
**Sites:** private only
**Answered (2026-12-30):** the code is built and live (v0.45.0), but the NBA's feed refuses Vercel's server (HTTP 403 on 2026-12-29 01:53 UTC, while the owner's PC got the same two files), so the live site shows no live game. The same page works when the site runs on the owner's PC (seen with NOP @ TOR on 2026-12-28). Should the live game be read by your own PC (it has to be on, and it only works there), or should the live game be taken out again? → First test if the browser can fetch the NBA files directly instead of the Vercel server. If yes, do that. If no, remove the live game.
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

### RK-70 — The Heat map is removed
**In short:** A team's Averages page has two views, "Typical stints" and "Game by game"; the Heat map is gone.
**Batch:** L
**Sites:** both
**Why (owner, 2026-12-28, picture of Miami's Heat map):** "is heat map useful for something that im not seeing", then "delete it then fuck heat maps".
**What:** `src/components/TeamView.tsx`: the "Heat map" button and view go, with their code, styles and tests (`chartLayout.ts`'s `fit` only if nothing else uses it). An old address that asks for the heat map opens "Typical stints". `PROJECT.md` and `SITES.md` are brought in line.
**Tests:** e2e (desktop and phone): two buttons; an old heat-map address lands on Typical stints.
**Estimate:** build ~20 min · suite ~10 min

## Held (needs the owner's "go"; never built from "build the backlog")

_(empty)_
