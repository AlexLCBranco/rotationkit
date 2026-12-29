# Feature backlog — rotationkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are RK-1 and up: a new item takes the highest RK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; RK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

Dropped: RK-64 (2026-12-27, owner: his bets and whiteboard marks do not have to appear on Hoop Rotations too, so the site does not move to gauntlet-home.vercel.app/rotations), RK-65 (2026-12-27, owner: his bets and whiteboard marks do not have to appear on Hoop Rotations too, so the site does not move to gauntlet-home.vercel.app/rotations), RK-66 (2026-12-27, owner: his bets and whiteboard marks do not have to appear on Hoop Rotations too, so the site does not move to gauntlet-home.vercel.app/rotations), RK-67 (2026-12-27, owner: his bets and whiteboard marks do not have to appear on Hoop Rotations too, so the site does not move to gauntlet-home.vercel.app/rotations)

## Ready

From the owner's walk-through of how he uses Hoop Rotations (2026-12-27, Claude chat). His words are in quotes.
Every item of this walk-through (RK-50 to RK-57) is for the private site, by his word (2026-12-27): "its the same deal as the other websites if this ever goes live there will be a private version and a public version so go all out here this isnt a public version". The public site keeps what it has until he says otherwise.

The player page, from the same walk-through (owner, 2026-12-27, with pictures of Davion Mitchell's page on his 1900 px screen, where the first game row started two thirds of the way down). How he gets there: "the search player thing". What he looks for: "usually its about his second half and or 4th quarter rotation". Colours are not part of these items: "colors are whatever right now we figure that out later". Sketches were shown in Claude chat and are not in the repo: the words here are what was agreed, and the builder shows him the result.

"Going all out" on the private site (owner, 2026-12-27: asked for "a list where going all out would improve stuff", then "all ur suggestions are fine and fuck the prop lines"). Prop lines beside his minutes are not planned: paid odds data. Nothing here is for the public site.

From the owner's batch of 2026-12-28 (Claude chat).

### RK-69 — Compare: two players, or one player against himself
**In short:** A "Compare" button puts two sets of rotation bars one above the other: two players, two stretches of one player, or one game against his usual.
**Batch:** K
**Sites:** private only
**Why (owner, 2026-12-28):** "compare option on rotationkit". Asked what to compare: "2 players and same player two stretches / usual stretch to a game".
**What:**
1. Where: the player page. A "Compare" button in its filter bar opens a second half under the first, on the same clock scale (the quarters line up exactly), each half with its own small filter bar.
2. Three ways to fill the second half, one switch: **Another player** (the search box; same filters as the first half until changed), **Same player, another stretch** (his own second set of filters: Last 5 against Season, With X against Without X, Home against Away…), **One game against his usual** (pick one of his games: that game's bar on top, his usual pattern over the chosen filters under it).
3. Between the two halves, one line of differences in plain words, from numbers the page already has: minutes, and by quarter when he first sits and when he comes back ("Q4: usually sits at 7:10, that night played all 12").
4. The address holds the comparison, so it can be reopened; "Close compare" goes back to the page as it was.
5. Phone (390 px): the halves stack and nothing scrolls sideways.
**Chosen in Claude chat, not yet confirmed by the owner:** the line of differences (step 3); stacked rather than side by side, so the clocks line up.
**Tests:** unit: the differences line from two fixtures. e2e desktop and phone: each of the three ways shows two halves on one scale; the address reopens it.
**Estimate:** build ~120 min · suite ~6 min

From the owner's batch of 2026-12-28 (Claude chat).

### RK-70 — The Heat map is removed
**In short:** A team's Averages page has two views, "Typical stints" and "Game by game"; the Heat map is gone.
**Batch:** L
**Sites:** both
**Why (owner, 2026-12-28, picture of Miami's Heat map):** "is heat map useful for something that im not seeing", then "delete it then fuck heat maps".
**What:** `src/components/TeamView.tsx`: the "Heat map" button and view go, with their code, styles and tests (`chartLayout.ts`'s `fit` only if nothing else uses it). An old address that asks for the heat map opens "Typical stints". `PROJECT.md` and `SITES.md` are brought in line.
**Tests:** e2e (desktop and phone): two buttons; an old heat-map address lands on Typical stints.
**Estimate:** build ~20 min · suite ~10 min

## Held (needs the owner's "go"; never built from "build the backlog")

_(empty)_
