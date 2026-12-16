# Feature backlog — rotationkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are RK-1 and up: a new item takes the highest RK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; RK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

### RK-40 — A private site and a public site from the same code
**In short:** Nothing changes on screen yet: the site learns to tell "my own copy" from "the copy for everyone", so links that are only for you can come back without ever showing to visitors.
**Batch:** L
**Sites:** both
**Answered (2026-12-16):** owner must add VITE_SITE=private in the rotationkit Vercel project's Environment Variables, then redeploy? (Everything else shipped in v0.22.0; the Vercel CLI is not logged in on this machine. Until then rotationkit.vercel.app is the public build: no calendarkit link, no "Private copy".) From the owner, 2026-12-15: "if this ever goes live we gonna have a separate version without the links just like with calendarkit"; "we gonna have personal versions and private versions of these websites". Same design calendarkit chose that day (calendarkit `GO_PUBLIC.md`, "Private and public versions": one codebase with a switch; read it first and use the same names so the two repos match). - One switch read in ONE file (`src/app/site.ts`): `IS_PRIVATE`, true only when the build has the setting `VITE_SITE=private`. No setting, a typo, anything else = public. Public is the default, so a mistake can only hide things, never show them. - Everything that is only for the owner asks that one switch. Nothing else in the code decides it (no hostname checks, no localStorage). - Today there is one site, rotationkit.vercel.app, and nobody outside has been sent to it: it becomes the private one (set `VITE_SITE=private` on its Vercel project, Production and Preview). If the Vercel CLI is not logged in, do everything else, leave this item in the backlog with `Blocked: owner must add VITE_SITE=private in the rotationkit Vercel project's Environment Variables, then redeploy?` and say so in the report. Where the public site will live is not decided here. - The footer of the private build says "Private copy" in small type, so the owner always knows which one he is on. The public build shows nothing. - The link to calendarkit on a game's score line (`GameLinks.tsx`; it opens the owner's own gauntlet site) becomes private-only. - New file `SITES.md` at the repo's root, read by BacklogKit (backlogkit BL-60); exact format: `Private: <url or "not live yet">` / `Public: <url or "not live yet">` on the first two lines, then `## Only on the private site` with one `- ` line per thing in plain words, then `## Only on the public site` the same way (or `- nothing`). Keep it true in the same commit as any change that adds or removes a private-only or public-only thing; add that rule to this repo's CLAUDE.md. - From now on every spec in this backlog has a `**Sites:** both | private only | public only` line under `**Batch:**` (calendarkit's rule; no word from the owner = private only). → Done. VITE_SITE=private set for Production and Preview, redeployed. Footer shows "Private copy".
**Tests:** unit: `IS_PRIVATE` for the setting absent / "private" / "public" / "Private " (only the exact word is private). e2e runs twice, once per build: the public build has no calendarkit link and no "Private copy" anywhere on the Home, a game, a team and a player page; the private build has both. A check script fails the build when the public bundle's files contain the text "hoopsjunkie".

### RK-42 — Team page, wide screens: a "Last game" card and a player's last 5 games on the right
**In short:** On a wide screen the empty right side of a team's page shows the team's last game, and when you point at a player it shows his last 5 games as small rotation rows.
**Batch:** M
**Sites:** both
**Answered (2026-12-15):** Which of these do you want on the right side: (a) team page "Last game" card; (b) team page, a player's last 5 games; (c) player page game log table; (d) every page, the next game and who is listed out? → "ok to all ur suggestions man": all four. (a) and (b) are this item, (c) is RK-43, (d) is RK-44.
Blocked: waits for rotationkit RK-37
The owner, 2026-12-15: "i think that there should be more stuff on that right side im open to suggestions". The right side is the space RK-37 frees. One right column, shown only when the window has at least 360 px free beside the chart and its squares; below that width, and on a phone, the column is not drawn at all (nothing moves under the chart).
- (a) "Last game" card, at the top of the column: date, opponent, home or away, final score with W or L, who did not play and why (the reasons the box score gives, as RK-21 shows them), and the five who were on the court at the end of the 4th quarter. The card opens that game's rotation page. It follows the page's season, not its other filters, and says so in small type.
- (b) Under it, "Last 5 games" for one player: point at (or click) a player's row and the column shows his last 5 games he played as small rotation rows (date, opponent, the four quarters' bars, MIN), newest first. Click pins him; click again or Esc unpins. With nobody picked it shows the row's hint: "Point at a player to see his last 5 games". Each small row opens that game.
- Reuse the existing bar component (`Stints.tsx`) and RK-38's label rules; no second chart code.
- The column never covers the chart, the squares or a tooltip; the chart's own hover text still works.
**Tests:** unit: the closing five and the not-played list for one fixed game read from the data; last 5 played games skip games he missed. e2e desktop at 1,920 px: the card shows the latest game's score; hovering a row fills "Last 5 games" with 5 rows, clicking pins, Esc unpins; no box overlaps the chart. e2e at 1,280 px and phone: no right column, screenshots unchanged.

### RK-43 — Player page, wide screens: his game log beside the charts
**In short:** On a wide screen a player's page shows a table of his games on the right: date, opponent, minutes, points, rebounds, assists.
**Batch:** M
**Sites:** both
Blocked: waits for rotationkit RK-37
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
Blocked: waits for rotationkit RK-37
From RK-42's answer, suggestion (d), owner's "ok to all", 2026-12-15.
- A small "Next game" box at the top of the right column (above RK-42's card on the team page, above RK-43's table on the player page): day, time in the visitor's own time zone, opponent, home or away, and the back-to-back mark the schedule pop-up already uses. Read it from the schedule data the site already has (`ScheduleChips.tsx`); no new source.
- Under it: "Missed the last game:" and the names with the box score's reason. The site has NO injury report for games not played yet, so it never says a player "is out" for the next game: the line is about the last game only, and its tooltip says "From the last game's box score. This is not an injury report."
- If the schedule data has no next game (season over, data missing): "No next game in the schedule yet."
- Not on Home, game pages or league pages (the owner's "every page" suggestion is cut to the pages that are about one team; say so in the report). Hidden under 360 px of free space and on a phone, like the rest of the column.
**Tests:** unit: next game for a team mid-season, on the last day of the schedule, and with a game today not played yet; the missed list from a fixed game. e2e desktop at 1,920 px: the box names a real upcoming opponent from the data and the missed line matches the last game's box score. e2e 1,280 px and phone: absent.

## Held (needs the owner's "go"; never built from "build the backlog")

_(empty)_
