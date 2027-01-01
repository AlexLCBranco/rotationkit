# Feature backlog — rotationkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are RK-1 and up: a new item takes the highest RK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; RK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

Dropped: RK-64 (2026-12-27, owner: his bets and whiteboard marks do not have to appear on Hoop Rotations too, so the site does not move to gauntlet-home.vercel.app/rotations), RK-65 (2026-12-27, owner: his bets and whiteboard marks do not have to appear on Hoop Rotations too, so the site does not move to gauntlet-home.vercel.app/rotations), RK-66 (2026-12-27, owner: his bets and whiteboard marks do not have to appear on Hoop Rotations too, so the site does not move to gauntlet-home.vercel.app/rotations), RK-67 (2026-12-27, owner: his bets and whiteboard marks do not have to appear on Hoop Rotations too, so the site does not move to gauntlet-home.vercel.app/rotations)

## Ready

_(empty)_

A batch from the owner (2027-01-01, Claude chat, 22 numbered notes with pictures of his live apps; the rotationkit ones are below, each with its number in that list). His words are in quotes. Pictures are not in the repo: what they showed is written in each item. Choices he made in the chat are written as decided; what Claude chat chose alone is under "Chosen in Claude chat, not yet confirmed by the owner" in the item.

### RK-72 — Quarters are four separate blocks
**In short:** The rotation chart is cut into four blocks, one under each of the Q1 to Q4 boxes, with the same gap between them as between the boxes.
**Batch:** A
**Why (owner, 2027-01-01, note 12, "imma need clearer barriers between quarters gimme some options"; of three options drawn under the quarter boxes he chose C, the gaps):** the picture showed a player's season chart: the four boxes Q1, Q2, Q3, Q4 on top with a gap between them, and under them one unbroken strip a game, with only a dashed line at halftime.
**What:**
1. Where: the chart of a player's games (the strips under the Q1 to Q4 boxes) and any other chart that draws a game as one strip across four quarters.
2. Each quarter is its own block, exactly under its box, left and right edges lined up with the box. The gap between blocks is the gap between the boxes; the halftime gap is a little wider. The dashed halftime line goes.
3. A stint that runs across a quarter's end is drawn in both blocks, and its label ("9:21", "6:54 · 3p") is written once, over the gap, as if the stint were whole.
4. Overtime is a fifth block when a game has one.
5. Phone width: the same, with the gap shrunk to what the boxes use there.
**Tests:** unit: a stint crossing a quarter gives two pieces and one label. e2e: each block's left edge equals its box's left edge, at desktop and phone width.
**Estimate:** build ~60 min · suite ~5 min

### RK-73 — Links to databallr on a player's page
**In short:** A player's page links to databallr's "with and without" lineups and to how a teammate changes his numbers.
**Batch:** A
**Why (owner, 2027-01-01, note 11, "incorporate databallr to everything thats relevant lets talk about it really cool website"; in the chat he said "im fine with ur suggestions": links first, its data later as an idea):** databallr (https://databallr.com, free) has tools the owner wants one click away. Read on 2027-01-01: its home page and llms.txt list only tool addresses (`/wowy`, `/StatLineShift`, `/last-games`, `/matchups`, `/dashboard`, `/live`), no address that opens a tool on one player, pair or game. So step 1 of this item is to find out, in a browser, whether a tool's address changes when a player (or pair, or game) is picked. Where it does, the link opens the tool already on him; where it does not, the link opens the tool and its hover text says "pick the player there". Never guess an address pattern.
**What:**
1. Where: the links of a player's page.
2. Two links: "WOWY" (databallr's WOWY Lineups) and "Stat line shift" (Stat Line Shift), for this player.
3. Private site only until the owner says otherwise (a public Hoop Rotations sending its visitors to another rotation-minded site is his call).
**Chosen in Claude chat, not yet confirmed by the owner:** private site only.
**Tests:** unit: the two links of a player.
**Estimate:** build ~20 min · suite ~5 min

## Held (needs the owner's "go"; never built from "build the backlog")

_(empty)_
