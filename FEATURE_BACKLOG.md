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

## Held (needs the owner's "go"; never built from "build the backlog")

_(empty)_
