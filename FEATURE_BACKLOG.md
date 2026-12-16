# Feature backlog — rotationkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are RK-1 and up: a new item takes the highest RK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; RK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

### RK-43 — Player page, wide screens: his game log beside the charts
**In short:** On a wide screen a player's page shows a table of his games on the right: date, opponent, minutes, points, rebounds, assists.
**Batch:** M
**Sites:** both
**Unblocked (2026-12-16):** rotationkit RK-37 shipped (v0.19.0)
Blocked: the player page has no chart views without per-game rows: every row of his list already shows MIN, PTS, REB and AST (RK-39), and the rule below says the table is not drawn where those numbers are already on every row, so it would never show. Should the table show on the player page anyway (beside his list, repeating its numbers, with W or L added), or should it go somewhere else, for example beside the team page's Game by game?
From RK-42's answer, suggestion (c), owner's "ok to all", 2026-12-15.
- A table in the right column of the player page: one row per game of the page's selection (it follows every filter, like RK-39's averages), newest first: date (opens the game's rotation page), opponent with @ or vs, W or L, MIN, PTS, REB, AST. A game he missed is a grey row with the reason. The averages line of RK-39 is the table's last row.
- Shown on the views that have no per-game rows (the charts). On Game by game, where RK-39 already puts these numbers on every row, the table is not drawn twice.
- Only when at least 360 px are free beside the charts; never on a phone. More games than fit: the table scrolls inside its own box, its head stays.
- Column heads use RK-39's tooltips.
**Tests:** unit: rows and order for a fixed selection with one missed game. e2e desktop at 1,920 px: the table's rows equal the selection's games and its PTS equal the box score's; on Game by game the table is absent. e2e 1,280 px and phone: absent, no sideways scroll.

## Held (needs the owner's "go"; never built from "build the backlog")

_(empty)_
