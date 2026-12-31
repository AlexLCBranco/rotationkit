# Feature backlog — rotationkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are RK-1 and up: a new item takes the highest RK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; RK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

Dropped: RK-64 (2026-12-27, owner: his bets and whiteboard marks do not have to appear on Hoop Rotations too, so the site does not move to gauntlet-home.vercel.app/rotations), RK-65 (2026-12-27, owner: his bets and whiteboard marks do not have to appear on Hoop Rotations too, so the site does not move to gauntlet-home.vercel.app/rotations), RK-66 (2026-12-27, owner: his bets and whiteboard marks do not have to appear on Hoop Rotations too, so the site does not move to gauntlet-home.vercel.app/rotations), RK-67 (2026-12-27, owner: his bets and whiteboard marks do not have to appear on Hoop Rotations too, so the site does not move to gauntlet-home.vercel.app/rotations)

## Ready

_(empty)_

A batch from the owner (2026-12-31, Claude chat, 24 numbered notes with pictures of his live apps; the Hoop Rotations ones are below, each with its number in that list). His words are in quotes. Pictures are not in the repo: what they showed is written in each item. Choices he made in the chat are written as decided; what Claude chat chose alone is under "Chosen in Claude chat, not yet confirmed by the owner" in the item.

### RK-71 — Narrow windows and split screen
**In short:** Every page stays usable in a half-screen window.
**Batch:** A
**Why (owner, 2026-12-31, notes 21 and 22, "we gotta fix the view of all our websites on smaller screens and split screens man its fucking terrible", "focus on calendarkit for those"):** CalendarKit goes first (CK-201) and writes the rules down; this item is the same pass here.
**What:**
1. Blocked until CalendarKit's CK-201 is built: read its `docs/NARROW.md` on that repo's `main` and follow the same rules and sizes for the private site.
   Owner's standing rule (2026-12-31): "a public version of any of his sites must work on every screen size, because it is public; a private site only has to fit the screens he uses". So the public side of Hoop Rotations (see `SITES.md`) is walked from 360 px to 2560 px wide, the sizes of CalendarKit's CK-202; the private side at CK-201's sizes.
2. Every page: no sideways scroll of the page (the rotation chart may scroll inside its own box), no text over other text, every control reachable.
3. A Playwright walk at those widths fails on sideways overflow or overlapping boxes, in the full check.
4. The report lists what each page drops at each width.
**Tests:** e2e: the overflow walk.
**Estimate:** build ~60 min · suite as the repo's full check

## Held (needs the owner's "go"; never built from "build the backlog")

_(empty)_
