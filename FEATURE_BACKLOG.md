# Feature backlog — rotationkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are RK-1 and up: a new item takes the highest RK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; RK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

### RK-45 — Player page: the rotation bars are the page
**In short:** On a player's page the rotation bars are much taller and wider and easy to read, and the small "His games" table on the right is gone.
**Batch:** A
**Sites:** private only
**Why (owner, 2026-12-21, with a picture of Trae Young's page):** "the main feature here is the fucking rotation bars i have to be able to read them better and way more clearly so make them bigger this right side little table doesnt mean much use that size".
**What:** on the player page (PlayerView.tsx, `.pl-side-wrap`):
- The "His games" box goes: every game's MIN, PTS, REB and AST are already at the right end of its bar row. Its last line ("Average · 28 games played 34:02 17.3 2.6 8.9") moves to a line right above the bars' header.
- The "Next game" box (with "Missed the last game") moves out of the side column to the empty space at the right of the player's name, as wide as it needs, so the side column is gone on this page and the bars take its width.
- Bar rows: about twice as tall as now, the text in a bar at 14px (12px now), the minutes between bars the same size, never cut. The date link, "Box score" and the Competitive / Blowout / TV tags keep their place at the left without wrapping onto a second line.
- Roster list at the left, filters and the "First change" / "Full Q4s" lines stay as they are.
- Phone (this site must work on phones): the bars keep today's phone layout but with the taller rows; nothing scrolls sideways.
- Judged on the owner's screen, about 1900 x 870: show him the page.
**Tests:** e2e at 1900 x 870: no "His games" box; the bar area is wider than before by the side column's width; row height and font size as above; no text clipped in a stint of 2 minutes or more. Phone width: no sideways scroll.

## Held (needs the owner's "go"; never built from "build the backlog")

_(empty)_
