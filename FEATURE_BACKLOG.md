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
From RK-42's answer, suggestion (c), owner's "ok to all", 2026-12-15.
- A table in the right column of the player page: one row per game of the page's selection (it follows every filter, like RK-39's averages), newest first: date (opens the game's rotation page), opponent with @ or vs, W or L, MIN, PTS, REB, AST. A game he missed is a grey row with the reason. The averages line of RK-39 is the table's last row.
- Shown on the views that have no per-game rows (the charts). On Game by game, where RK-39 already puts these numbers on every row, the table is not drawn twice.
- Only when at least 360 px are free beside the charts; never on a phone. More games than fit: the table scrolls inside its own box, its head stays.
- Column heads use RK-39's tooltips.
**Tests:** unit: rows and order for a fixed selection with one missed game. e2e desktop at 1,920 px: the table's rows equal the selection's games and its PTS equal the box score's; on Game by game the table is absent. e2e 1,280 px and phone: absent, no sideways scroll.

### RK-44 — Next game, and who missed the last one, on team and player pages
**In short:** Team and player pages say when the team plays next and against whom, and who sat out its last game.
**Batch:** M
**Sites:** both
**Unblocked (2026-12-16):** rotationkit RK-37 shipped (v0.19.0)
From RK-42's answer, suggestion (d), owner's "ok to all", 2026-12-15.
- A small "Next game" box at the top of the right column (above RK-42's card on the team page, above RK-43's table on the player page): day, time in the visitor's own time zone, opponent, home or away, and the back-to-back mark the schedule pop-up already uses. Read it from the schedule data the site already has (`ScheduleChips.tsx`); no new source.
- Under it: "Missed the last game:" and the names with the box score's reason. The site has NO injury report for games not played yet, so it never says a player "is out" for the next game: the line is about the last game only, and its tooltip says "From the last game's box score. This is not an injury report."
- If the schedule data has no next game (season over, data missing): "No next game in the schedule yet."
- Not on Home, game pages or league pages (the owner's "every page" suggestion is cut to the pages that are about one team; say so in the report). Hidden under 360 px of free space and on a phone, like the rest of the column.
**Tests:** unit: next game for a team mid-season, on the last day of the schedule, and with a game today not played yet; the missed list from a fixed game. e2e desktop at 1,920 px: the box names a real upcoming opponent from the data and the missed line matches the last game's box score. e2e 1,280 px and phone: absent.

## Held (needs the owner's "go"; never built from "build the backlog")

_(empty)_
