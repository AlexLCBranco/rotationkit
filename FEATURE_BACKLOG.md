# Feature backlog — rotationkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are RK-1 and up: a new item takes the highest RK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; RK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

### RK-49 — Whiteboard widgets: a look made for the whiteboard, not the website's
**In short:** Nothing changes on the site itself: the three widgets the gauntlet shows get their own compact layout that stays readable when small.
**Batch:** A
**Sites:** private only
**Why (owner, 2026-12-25, in Claude chat, on a player's bars widget on a whiteboard page, drawn as the site's whole block shrunk until nothing could be read):** "doesnt work in a gauntlet setting it has to look differently than the website".
**What:**
1. The kit's widgets (RK-48) stop drawing the site's block. Each has a widget layout: one title line (player or game, team, the range), then the content at full width.
2. A player's bars: no site heading, no "Change" button, no photo block, no "based on N games" line; the averages line stays; each game is one row (day and opponent, the bars, MIN PTS REB AST) with type at least as big as the Slate widget's small text.
3. One game's chart and a team's first changes: the same treatment (title line, content at full width, the site's page furniture gone).
4. The layout fills the box the gauntlet gives it and scales with it; nothing is cut and nothing needs a scroll bar. The kit's names and `data-state` stay, so the gauntlet needs no change to load it; raise the kit's number only if a name changes.
5. The site's own pages keep their look.

**Not confirmed by the owner (Claude chat chose; say so in the report):** which parts go and which stay (points 2 and 3). He said only that it must look different from the website; the report should show a picture of each widget so he can say what is still wrong.
**Tests:** unit / component: each widget at 600 x 300 has no element outside its box and no scroll bar; the title line's parts. e2e: the kit's demo page shows the three widgets in the new layout; a site page's picture is unchanged.
**Estimate:** build ~60 min · suite ~5 min

## Held (needs the owner's "go"; never built from "build the backlog")

_(empty)_
