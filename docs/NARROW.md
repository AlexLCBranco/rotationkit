# Smaller windows: the rules, and what each page gives up (RK-71)

The rules are calendarkit's `docs/NARROW.md` (CK-201). The owner's standing rule (2026-12-31): "a public version of any of
his sites must work on every screen size, because it is public; a private site only has to fit the screens he uses".

## The sizes

- **Private site**: 1536 and 1366 x 890, 1280 x 890 and 650 (his small monitor), 960 x 870 and 650 (half of the big screen),
  640 x 870 and 650 (half of the small one).
- **Public site**: 360, 390, 430, 600, 768, 1024, 1280, 1366, 1536, 1920 and 2560 wide, each 640 and 870 high.

At each: the page never scrolls sideways, no text is over other text, cut, or broken inside a word, the header is two lines,
every control can be reached. The rotation charts may scroll inside their own box. A table may do that only on a phone
(under 600 px), with the name pinned (RK-4); from 600 px up every table fits.

## The order in which a page gives way

1. The empty space. 2. The secondary things (tags, running totals, what another page says too). 3. The columns: what stood
side by side goes one under the other. **Never:** a name, the minutes, the score, the back-to-back mark, bars too thin to read.

## The steps (the window's width; `src/app/phone.ts`, the last block of `src/styles.css`)

| Step | Window | What asks for it |
|---|---|---|
| half | 600 to 1199 px | `useHalf()` |
| slim | 600 to 899 px | `useSlim()` |
| phone layout | under 768 px | `usePhone()` (RK-4), as before |

## What each page drops

| Page | Small monitor (1280) | Half a big screen (960) | Half a small screen (640) |
|---|---|---|---|
| Header | nothing | the first part of a long path | also the site's name; "Go anywhere" is an icon |
| Home | nothing | nothing | the day's Q4 leaders go under the games |
| A game | the list's tag columns from the right (rest days, TV / Cup, busy stretch; the back-to-back stays) | the list folds behind "☰ Games" and opens over the game | also "Starter" and the running count of fouls in the table |
| Its 4th quarter | "Every change" goes under the chart | also the list | the same |
| A player | nothing | the left column goes over his games, the roster behind a button; a game's marks under its date; in the game log "Starter" and the fouls of each quarter | also the kind of game in the log, and the minutes per half as columns (a line under the row) |
| A comparison | nothing | the left column goes over it | the filters fold |
| A team | nothing | "First change" is a table of its own; the close games beside Closers | also the fouls of each quarter |
| Leaders, Full Q4, rest and return | nothing | one column, not two; public: the dots over the table | the same |
| How to read this | nothing | nothing | nothing |

On a phone (public site): the 4th quarter drops its two foul columns (the marks on the bars stay); under 380 px Home's cards
drop HOME / AWAY (the "@" says it). Over a player's bars only the first overtime has its name.

## The check

`e2e/narrow.spec.ts` (public) and `e2e/private-narrow.spec.ts` open every page, make the window every size above and list what
does not fit (`e2e/fit.ts`); also the open panels, and that names, minutes, scores and readable bars stay. `RK_LETTERS=0.04em` runs them with
letters as wide as on GitHub's machine, whose font is wider: a table that only just fits here does not fit there. A new page goes on the
list in `e2e/narrow.ts`.
