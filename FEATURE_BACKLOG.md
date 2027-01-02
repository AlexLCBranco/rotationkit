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

### RK-75 — A game's two teams: their lineups on Cleaning the Glass
**In short:** A played game gains two links, one per team, to every lineup that team has played this season and how each did, on Cleaning the Glass.
**Batch:** A
**Sites:** private only
**Why (owner, 2027-01-02, Claude chat, the deep dive on Cleaning the Glass: "add all these in"; Claude chat called this one marginal, since RK-74's databallr link already leads to a game's groups):** Cleaning the Glass (https://cleaningtheglass.com, by Ben Falk, who worked for the Sixers and the Blazers) takes garbage time and end-of-quarter heaves out of every number and puts a percentile beside each. It costs $5 a month or $50 a year, but every page shows its first table free and locks the rest. A team's Lineups page gives, free, every five it has played, by position, with its possessions, point differential and four factors on offense and defense: the season's answer to "was that five any good", next to this site's chart of one game.
**Read in a browser (2027-01-02, Claude chat, the owner's Chrome, logged out; pages were loaded and read as text, not looked at):** `https://cleaningtheglass.com/stats/team/27/lineups` answered San Antonio's lineups (a table of 279 rows, no lock on it; the shooting and play-context versions are for subscribers). The same page takes `?min_possessions=<n>` and `?last_games=<n>` (read on the league's Lineups page, where each gave a different table; not read on a team's page). The site's own team numbers, read off `https://cleaningtheglass.com/stats/teams` (its 30 links, by team name; the pairing with the three-letter codes is Claude chat's): ATL 1, BOS 2, BKN 3, CHA 4, CHI 5, CLE 6, DAL 7, DEN 8, DET 9, GSW 10, HOU 11, IND 12, LAC 13, LAL 14, MEM 15, MIA 16, MIL 17, MIN 18, NOP 19, NYK 20, OKC 21, ORL 22, PHI 23, PHX 24, POR 25, SAC 26, SAS 27, TOR 28, UTA 29, WAS 30. `/stats/team/27` answered "San Antonio" and `/stats/team/8/lineups` answered "Denver"; the other 28 were not opened.
**What:**
1. A played game's score line, after RK-74's links when they are there: "CTG lineups: <AWAY> ↗ · <HOME> ↗", each to `https://cleaningtheglass.com/stats/team/<number>/lineups`, from the list above. Hover: "Cleaning the Glass: every five <team> has played this season and how it did, garbage time left out."
2. A team with no number in the list gets `https://cleaningtheglass.com/stats/teams` and the hover says "pick the team there".
3. Links only: nothing of the site is drawn or read by the app.
4. `SITES.md` gets it, as private only.
**Tests:** unit: the two addresses of a game, and of a team not in the list. e2e (desktop and phone): they are on the private build and not on the public one.
**Estimate:** build ~15 min · suite ~10 min

### RK-76 — A played game: a link to how it went on Inpredictable
**In short:** A played game gains a "Win probability" link that opens that very game on Inpredictable: a line showing who was winning at every moment, and which players changed it most.
**Batch:** A
**Sites:** private only
**Why (owner, 2027-01-02, Claude chat, the deep dive on Inpredictable; to the three links Claude chat said it would build: "whatever u suggest"):** Inpredictable (https://www.inpredictable.com, its tools at https://stats.inpredictable.com; one person's hobby site, free, no account) draws the win probability of every NBA game since 1996-97, moment by moment, and says which player moved it most. Next to this site's chart of who was on the floor, it says when the game was really decided.
**Read in a browser (2027-01-02, Claude chat, the owner's Chrome, logged out; pages were loaded and read as text, not looked at):** `https://stats.inpredictable.com/nba/wpBox.php?gid=0022600489` opened "Philadelphia 76ers 113, Milwaukee Bucks 101" (played 2027-01-01, read about three hours after it ended): the win-probability line of the whole game, "Excitement 1.9", "Comeback 1.4", "MVP Tyrese Maxey (PHI): +38.9%", a table per team of each player's win probability added, points and pace by quarter, each team's on/off and the games most like it. The id in the address is the NBA's own game id. A game still to be played answered HTTP 500 with no page at all (`?gid=0022600492`, CHA v CLE, and `?gid=0022600495`, NOP v MIA, both of 2027-01-02; ids from rotationkit's schedule), so the link is for finished games only. No login, lock or price on any page opened. Not read: how soon after the end the page is there, a game during play (the site's live page answered HTTP 500 at that hour), and what each column's short name means.
**What:**
1. A played game's score line, after RK-75's links when they are there: "Win probability ↗" to `https://stats.inpredictable.com/nba/wpBox.php?gid=<the game's id>` (the game ids here are the NBA's, as in `data/<season>/schedule.json`). Hover: "Inpredictable: who was winning at every moment of this game, and which player changed it most."
2. Only on a game with status final. A game still to play or being played gets no link: its page there is an error.
3. The address goes in `src/app/gameLinks.ts`, with the other outside addresses.
4. A link only: nothing of the site is drawn or read by the app (I-9).
5. `SITES.md` gets it, as private only.
**Tests:** unit: the address of a played game. e2e (desktop and phone): it is on a played game of the private build and not on the public one.
**Estimate:** build ~15 min · suite ~10 min

A batch from the owner (2027-01-02, Claude chat, 31 numbered notes with pictures of his live apps; the rotationkit ones are below, each with its number in that list). His words are in quotes. Pictures are not in the repo: what they showed is written in each item. Choices he made in the chat are written as decided; what Claude chat chose alone is under "Chosen in Claude chat, not yet confirmed by the owner" in the item.

### RK-77 — A player's games: shots and turnovers
**In short:** The table of a player's games gains "FG" (made and tried, "2-5") and "TO" (turnovers) after AST.
**Batch:** B
**Sites:** private only
**Why (owner, 2027-01-02, note 16, "add fg/fga and turnovers here"):** the picture showed the table's columns MIN, 1ST, 2ND, PTS, REB, AST with three games (9:18, 5:21, 3:56, 4, 1, 2 on the first line).
**What:**
1. Where: the games of a player's page (`src/components/PlayerBand.tsx`, the heads "1st" and "2nd" are there).
2. Two columns after AST: "FG", made-tried ("2-5"), and "TO".
3. First read whether the data kept for each game has shots made, shots tried and turnovers. What is missing is added from the same source the other numbers come from, in the data job; never worked out or guessed. A game without them shows "–".
4. Phone (390 px): the table must not scroll the page sideways; say in the report how the two columns fit.
5. `SITES.md` gets it, as private only.
**Chosen in Claude chat, not yet confirmed by the owner:** private only (he said nothing about the public site).
**Tests:** unit: a game's line with and without the numbers. e2e (desktop and phone): the two heads are there.
**Estimate:** build ~40 min · suite ~10 min

### RK-78 — "Copy picture" on a game's rotation chart
**In short:** A game's rotation chart gains a "Copy picture" button.
**Batch:** B
**Sites:** private only
**Why (owner, 2027-01-02, note 28, "actually a share option for most places makes sense make me a list with places where u think it makes sense"; Claude chat's list for rotationkit was a game's rotation chart, and he took nothing off it):** a team's page already has "Share" (`src/components/TeamView.tsx`) and the app has its own `copyAsImage`.
**What:**
1. First read which pages already have Share or "Copy as image", and say so in the report.
2. A game's chart: "Copy picture", the chart with the game's title and score, no buttons in it.
3. `SITES.md` gets it, as private only.
**Chosen in Claude chat, not yet confirmed by the owner:** private only. The place is confirmed (owner, 2027-01-02, read the list back: "keep all").
**Tests:** e2e (desktop and phone): the button is on a game's chart and ends with "Copied".
**Estimate:** build ~30 min · suite ~10 min

## Held (needs the owner's "go"; never built from "build the backlog")

_(empty)_
