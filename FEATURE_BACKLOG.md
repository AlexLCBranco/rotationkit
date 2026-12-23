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

## Held (needs the owner's "go"; never built from "build the backlog")

_(empty)_
