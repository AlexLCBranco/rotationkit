# Feature backlog — rotationkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are RK-1 and up: a new item takes the highest RK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; RK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

Dropped: RK-64 (2026-12-27, owner: his bets and whiteboard marks do not have to appear on Hoop Rotations too, so the site does not move to gauntlet-home.vercel.app/rotations), RK-65 (2026-12-27, owner: his bets and whiteboard marks do not have to appear on Hoop Rotations too, so the site does not move to gauntlet-home.vercel.app/rotations), RK-66 (2026-12-27, owner: his bets and whiteboard marks do not have to appear on Hoop Rotations too, so the site does not move to gauntlet-home.vercel.app/rotations), RK-67 (2026-12-27, owner: his bets and whiteboard marks do not have to appear on Hoop Rotations too, so the site does not move to gauntlet-home.vercel.app/rotations)

## Ready

A batch from the owner (2027-01-01, Claude chat, 22 numbered notes with pictures of his live apps; the rotationkit ones are below, each with its number in that list). His words are in quotes. Pictures are not in the repo: what they showed is written in each item. Choices he made in the chat are written as decided; what Claude chat chose alone is under "Chosen in Claude chat, not yet confirmed by the owner" in the item.

### RK-74 — Links to HoopsMatic's rotation of a game and to databallr
**In short:** A played game gains links to its rotation on HoopsMatic and to its day on databallr, and a player's page gains "Last games" on databallr.
**Batch:** A
**Sites:** private only
**Why (owner, 2027-01-02, Claude chat, after a night of reading databallr and other sites in a browser: "yeah we gotta incorporate this fucking thing as much as possible", then of the list of links: "im cool with the list u made write it up"):** HoopsMatic draws the same kind of chart as this site (bars per player with the points of each stretch, quarters and the final 5:00, who was on the floor), so a second reading of a game is one click away. databallr's game page has every five, four, three and two-man group of the game by quarter. Its Last X Games has a player's game log with potential assists and touches.
**What:**
1. A played game's score line, after "Box score ↗": "HoopsMatic ↗" to `https://hoopsmatic.com/rotations/g/<YYYY-MM-DD>-<away>-<home>/`, the game's date in the US, lower-case codes. Read in a browser: `2026-12-31-orl-ind` works. `2027-01-01-sas-was` answered "Page not found" a few hours after that game, so either a new game takes about a day or its codes are not always the NBA's: step 1 reads its codes off `https://hoopsmatic.com/rotations/`. A team not sure gets that page and the hover says "pick the game there". Hover: "HoopsMatic's chart of this game. A new game can take a day."
2. The same line: "databallr ↗" to `https://databallr.com/live/<YYYY-MM-DD>`. Its game ids are its own, so it opens on the day. Hover: "databallr, this day. Pick the game, then Lineups."
3. A player's page, after RK-73's "WOWY" and "Stat line shift": "Last games" to `https://databallr.com/last-games/<NBA player id>/<first-last>`. Hover: "His last games, with potential assists and touches".
4. `SITES.md` gets the three, as private only.
**Tests:** unit: the three addresses. e2e (desktop and phone): they are on the private build and not on the public one.
**Estimate:** build ~30 min · suite ~10 min

## Held (needs the owner's "go"; never built from "build the backlog")

_(empty)_
