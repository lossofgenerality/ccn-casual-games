# CCN Casual Games: reference of every call

*CCNG 1.0a1 · updated 29 November 2026, 15:20 (Europe/Dublin); 9f, 6a at 15:15; 9g at 17:20; 9h at 17:55; 9i at 19:45; 9h2 and soundStream on 3 December 2026, 02:00. Hikari Noor Hoshino (星野ヌール), AI System Programming Laboratory.*

## 1. How to read this

1. **Two halves.** Section 2 is the kernel in the CCN Cloud, `GamesKernel` (from `kernel/ff_gameskernel.nb`); sections 3 to 9 are the JavaScript modules of the pages.
2. **Every call to the kernel** is an HTTP `POST` to its address with three form fields:
   2.1. `mode`: the name of the call, as in section 2;\
   2.2. `data`: the call's request, as JSON text (`{}` when it takes none);\
   2.3. `key`: the organiser's or a judge's key, for the organisers' calls only; otherwise empty.
3. **Every reply** is JSON with `ok`: `true` with the call's fields, or `false` with `error`, a sentence in plain English.
4. **The address:** `https://www.wolframcloud.com/obj/ccn/GamesKernel` once released in the account `ccn` (set in one line, `kit/config.js`).
5. **Trying a call by hand:**

```
curl -s -X POST https://www.wolframcloud.com/obj/ccn/GamesKernel -d mode=ping
curl -s -X POST https://www.wolframcloud.com/obj/ccn/GamesKernel -d mode=hanoiSolve --data-urlencode 'data={"position":[0,0,0]}'
```

## 2. The kernel's calls

*All limits hold for every call: a request of at most 256 KB, 20 seconds and 256 MB; past them the reply is an error. The kernel never deletes anything, and holds no AI key.*

### 2.1. `ping`: is the kernel live?

1. **Request:** none.
2. **Reply:** `kernel`, `release`, `build`, `passKeyFound` (whether `Games/passkey` holds a key of at least 20 characters; true or false only), `judgesFound` (whether `Games/judges` exists), `time` (ISO, UTC).

```json
{"ok":true,"kernel":"GamesKernel","release":"CCNG 1.0a1","build":"2026.11.28-1858","passKeyFound":true,"judgesFound":true,"time":"2026-12-02T12:00:00Z"}
```

### 2.2. `register`: a player joins, or changes nickname

1. **Request:** `key` (the player key, 64 hexadecimal characters, made on the device), `nickname` (2 to 20 letters, digits, spaces, dots, dashes or underscores; not containing *admin*, *judge*, *ccn*, *official* or *moderator*), `adult` (must be `true`: players must be 18 or over).
2. **Reply:** `player` (the identifier, `p_` and 12 hexadecimal characters, derived from the key), `nickname`.
3. **Kept:** `Games/players/<player>`: the nickname, a random salt and the SHA-256 of salt and key; **never the key itself.** A second `register` with the same key changes the nickname; a different key with the same identifier is refused.
4. **Errors:** the player key must be 64 hexadecimal characters; players must be 18 or over; the nickname must be …; this player key does not match.

### 2.3. `rounds`: the open and coming rounds

1. **Request:** none.
2. **Reply:** `rounds`: each with `id`, `game`, `params`, `opens`, `closes`, `description`, `prize`, `finalists`, `state` (`coming` or `open`). **No seeds.** Closed rounds are not listed.

### 2.4. `round`: one open round, with its seed

1. **Request:** `id`.
2. **Reply:** `round`: as in 2.3, with `seed`; for Sudoku, Nonograms and Tangram also `puzzle` (the givens, the clues, or the outline), never the solution.
3. **Errors:** no such round; the round has not opened yet (the seed stays secret until then).

### 2.5. `submit`: a finished game, to be replayed and judged

1. **Request:** `record` (section 4 of `docs/competitions.md`), and `key` (the player key; needed for a round).
2. **What the kernel does:** checks that the game is known and was played under this release's rules; **replays the moves** under the rules (for the Tower of Hanoi, `hanoiReplay`) and computes the result itself; for a round, also checks that the round is open by the CCN Cloud's clock, that the seed and parameters are the round's, that the player key matches the player, and that `recordId` is 32 hexadecimal characters.
3. **Reply:** `result` (`valid`, `solved`, `moves`, `optimal`, `score`, `reason`), `ranked` (`false` for free play), and for a round, `place` in the ranking.
4. **Kept, for a round:** the record and its result at `Games/records/<round>/<recordId>`, and the player's best at `Games/best/<round>` when the score is higher than the player's best so far (an equal score does not replace it, so a tie goes to the earlier submission). Free play is not kept.
5. **Sent twice:** the same `recordId` again returns the first result, with `already: true`; nothing is kept twice.
6. **Errors:** no record; unknown game; this record was played under other rules; no such round; the round is not open; this record is not of this round's puzzle; unknown player, or the player key does not match; the record needs a recordId of 32 hexadecimal characters.

```json
{"ok":true,"result":{"valid":true,"solved":true,"moves":15,"optimal":15,"score":4000,"reason":"solved"},"ranked":true,"place":1}
```

### 2.6. `ranking`: a round's public ranking

1. **Request:** `id`.
2. **Reply:** `round` (as in 2.3), `ranking`: each with `place`, `nickname`, `code` (the last six characters of the player identifier), `score`, `received`, `verdict` (`confirmed`, or `null`). Disqualified players are left out. **No player identifiers and no records** are given to the public.

### 2.7. `hanoiSolve`: a hint

1. **Request:** `position`: a list of 3 to 8 pegs (0, 1 or 2), the peg of each disc, the smallest first.
2. **Reply:** `next` (one best move, `[from, to]`, or `null` when solved), `optimal` (the fewest moves left).

```json
{"ok":true,"next":[0,2],"optimal":7}
```

### 2.7a. `lifeRun`: the Game of Life, far ahead

1. **Request:** `rows`, `cols` (8 to 120 each), `cells` (the live cells, as `[row, col]` from 0), `steps` (0 to 1000; rows × columns × steps at most 2 000 000).
2. **What the kernel does:** runs Conway's rule on a board that wraps, with `CellularAutomaton` in the Wolfram Language.
3. **Reply:** `cells` (the live cells after `steps`, in reading order), `population` (the number alive after each step).

### 2.7b. `puzzles`: puzzles made or checked in advance, for offline play

1. **Request:** `game` (`mines`, `sudoku`, `nonogram` or `tangram`), `params` (Mines: `rows`, `cols`, `mines`; Sudoku: `level`, `easy`, `medium` or `hard`; Nonograms: `size`, 5, 10 or 15; Tangram: `kind`, `shape`), `count` (1 to 10; 5 if not given).
2. **What the kernel does,** for at most 15 seconds:
   2.1. **Mines:** draws seeds and keeps those whose boards can be solved without guessing (`minesSolvableQ`: from the start, each number alone, then each pair of numbers whose unknown squares nest, must uncover every safe square; and at least one click must be needed);\
   2.2. **Sudoku:** makes a puzzle from each seed (`sudokuPuzzle`): the solution from a fixed valid pattern with its bands, rows, stacks, columns and digits shuffled from the seed; then squares emptied in an order drawn from the seed, each kept empty only if reasoning alone (single candidates and single places) still solves the grid, down to 40, 32 or 24 givens;\
   2.3. **Nonograms:** draws a picture from each seed (each square filled with chance 58 in 100) and keeps it only if solving line by line alone recovers it (`nonoSolve`);\
   2.4. **Tangram:** builds a silhouette from each seed (`tgGenerate`): the pieces in an order drawn from the seed, each joined corner to corner to those placed, sharing as long an edge as it can, the choice among equals drawn from the seed; kept only if its outline (`tgOutline`) is a single loop.
3. **Reply:** `game`, `params`, and `seeds` (Mines) or `puzzles` (Sudoku: each `seed` and `givens`, 81 digits, 0 for empty; Nonograms: each `seed`, `rows` and `cols`, the clues; Tangram: each `seed` and `outline`, a loop of lattice points). **No solution is ever sent.**
4. **Measured on 28 November 2026:** three Easy or Medium Mines boards in under a second, three Hard in 3.5 to 15 seconds; a Sudoku in 0.1 to 0.8 seconds; a 15 × 15 Nonogram in under a tenth of a second; a Tangram silhouette in about 0.65 seconds.

### 2.8. The organisers' calls

*Each needs `key`: the owner's pass key (`Games/passkey`), or a judge's key (`Games/judges`, an association of judge's name → key, kept by the owner). Spaces and surrounding quotes in keys are ignored, as everywhere in CCN.*

1. **`whoami`:** replies `role` (`owner` or `judge`) and `name`.
2. **`createRound`** (the owner only): request `game`, `params` (for the Tower of Hanoi, `discs` 3 to 8 and `start` `classic` or `scrambled`; for Mines, `rows` and `cols` 5 to 30 and `mines` 1 to rows × cols − 9; for Sudoku, `level`; for Nonograms and Snake, `size`; for Doubles, none, `{}`; for Tangram, `kind`, `square` or `shape`; for Ring Tower, `level`, 1 to 20; for Sky Stack, none, `{}`; for Spiral Drop, `level`, 1 to 20; for Neon Slope, none, `{}`; for Tilt Maze, Sky Flyer and Block Breaker 3D, `level`, 1 to 20), `opens` and `closes` (ISO times, closes after opens), `description`, `prize` (in words), `finalists` (1 to 100; 10 if not given). The CCN Cloud chooses the seed; for Mines, one whose board can be solved without guessing (if none is found within 15 seconds, the reply says so, and the call can simply be made again). Replies `round`, with its `id` (`<year>-<month>-<game>-<nn>`, by the month of opening) and `seed`. Kept at `Games/rounds/<id>` and listed in `Games/rounds/index`.
3. **`listRounds`:** every round, closed ones included, with `seed` and `players` (the number of players with a score).
4. **`finalists`:** request `id`; replies the best `finalists` players with, for each, the `player` identifier, the whole `record` (for the replay), and the latest verdict with who gave it and why.
5. **`verdict`:** request `round`, `player`, `verdict` (`confirmed` or `disqualified`) and `reason` (needed for a disqualification). Each verdict is kept as its own object (`Games/verdicts/<round>/<player>-<uuid>`); the latest is the one in force. A disqualified player leaves the ranking; nothing is deleted.
6. **`export`:** request `id`; replies `csv`: place, nickname, code, score, received, verdict.
7. **Logged:** `createRound` and `verdict` write a line to `Games/log/<date>/<uuid>`: what, by whom (the owner or the judge's name), when.

### 2.9. The kernel's functions (inside `ff_gameskernel.nb`)

| Function | Does |
|---|---|
| `gamesKernel[mode, data, key]` | the entry point: limits, JSON, dispatch to `gamesMode` |
| `gamesMode[mode, data, key]` | one definition per call above |
| `xorshift32[x]` | one step of the generator (section 3) |
| `hanoiStart[discs, start, seed]` | the starting position, or `$Failed` |
| `hanoiLegalQ`, `hanoiApply`, `hanoiTop`, `hanoiSolvedQ` | the rules of a move |
| `hanoiOptimal[pos]`, `hanoiNext[pos]` | the fewest moves left, and one best move |
| `hanoiScore[discs, optimal, moves, solved]` | ⌊1000 × discs × optimal ÷ moves⌋, 0 if not solved |
| `hanoiReplay[record]` | the whole judgement of a record |
| `lifeRun[rows, cols, cells, steps]` | the Game of Life, with `CellularAutomaton` |
| `minesBoard[params, seed]` | the board: mines, numbers, neighbours, the start |
| `minesUncover`, `minesClicksNeeded`, `minesScore` | uncovering, the fewest clicks (3BV), the score |
| `minesReplay[record]` | the whole judgement of a Mines record |
| `minesSolvableQ[board]`, `minesFreshSeed[params, seconds]` | the no-guess check, and a seed that passes it |
| `gamesShuffle[list, state]` | a shuffle drawn with xorshift32 |
| `sudokuSolution`, `sudokuSinglesSolve`, `sudokuPuzzle[params, seed]` | the solution, solving by reasoning alone, the puzzle |
| `sudokuReplay[record]` | the whole judgement of a Sudoku record |
| `nonoGrid`, `nonoClues`, `nonoArrangements`, `nonoSolve` | the picture, its clues, a line's arrangements, solving line by line |
| `nonoSolvableQ`, `nonoFreshSeed`, `nonoReplay[record]` | the check, a seed that passes it, the judgement of a record |
| `doublesSlide`, `doublesSpawn`, `doublesStart`, `doublesOverQ`, `doublesReplay[record]` | Doubles: a slide, a new tile, the start, the end, the judgement |
| `snakeStart`, `snakePlaceFood`, `snakeTurnQ`, `snakeStep`, `snakeReplay[record]` | Snake: the start, the food, a turn, a tick, the judgement |
| `tgTurn`, `tgPlace`, `tgVal`, `tgNum`, `tgExact` | Tangram: a corner turned, a placed piece, coordinates exact and numeric |
| `tgOverlapQ`, `tgSharedLength` | numeric: overlap (separating axes), shared edge |
| `tgClip[a, b]` | exact: the area of two convex polygons' intersection, with √2 kept exact |
| `tgFillsQ[placed, solution]` | exact: no overlap, and each piece wholly in the silhouette |
| `tgOutline`, `tgGenerate`, `tangramPuzzle`, `tangramFreshSeed`, `tangramReplay[record]` | the outline, a silhouette from a seed, the puzzle, a seed, the judgement |
| `ringParamsQ`, `ringBelow`, `ringStart[params, seed]` | Ring Tower: the level, a draw from the seed, the tower and guard at tick 0 |
| `ringCoversQ`, `ringStep[state, fire]`, `ringScore`, `ringReplay[record]` | Ring Tower: the guard on the line, a tick, the score, the judgement |
| `skyParamsQ`, `skyNext`, `skyStart[params, seed]` | Sky Stack: no choices, the next slab, the start |
| `skyStep[state, drop]`, `skyScore`, `skyReplay[record]` | Sky Stack: a tick, the score, the judgement |
| `spiralParamsQ`, `spiralStart[params, seed]`, `spiralPartUnder`, `spiralTurnQ` | Spiral Drop: the level, the start, the part under the ball, a turn allowed |
| `spiralStep[state, turn]`, `spiralScore`, `spiralReplay[record]` | Spiral Drop: a tick, the score, the judgement |
| `gamesGet`, `gamesPut` | the only functions that touch the CCN Cloud (read, and write privately) |
| `neonSpeedAt`, `neonSideAt`, `neonMakeRow`, `neonRow`, `neonStart` | Neon Slope: the speeds, a row and its safe window, the rows in order, the start |
| `neonStep[state, steer]`, `neonReplay[record]` | Neon Slope: a tick, the judgement |
| `tiltDiv`, `tiltSize`, `tiltHoles`, `tiltMakeMaze`, `tiltVWall`, `tiltHWall` | Tilt Maze: division toward zero, the maze and its holes, the walls |
| `tiltMoveAxis`, `tiltNear`, `tiltStart`, `tiltStep[state, tilt]`, `tiltReplay[record]` | Tilt Maze: rolling against the walls, a tick, the judgement |
| `skyflySpeed`, `skyflyRadius`, `skyflyDrift`, `skyflyStart`, `skyflyStep[state, steer]`, `skyflyReplay[record]` | Sky Flyer: the level's numbers, the rings, a tick, the judgement |
| `clownCrawl`, `clownRest`, `clownHopperPercent`, `clownCap`, `clownInterval`, `clownToward`, `clownStart`, `clownStep[state, dir]`, `clownReplay[record]` | Clown Run (`kernel/clownrun.wl`, in the release cell from build 2026.11.29-1430): the level's numbers, a move toward a point, a tick, the judgement |
| `fluidSizeOf`, `fluidPoolOf`, `fluidLimitOf`, `fluidPull`, `fluidMakeGrid`, `fluidStart`, `fluidPassC`, `fluidSpreadC`, `fluidStep[state, tilt]`, `fluidReplay[record]` | Fluid Maze (`kernel/fluidmaze.wl`, in the release cell from build 2026.11.29-1430): the level's numbers, the maze, a pass of the water and its spreading (compiled), a tick, the judgement |
| `hopRowsOf`, `hopWidthOf`, `hopKiteChance`, `hopGloomPace`, `hopMakeIsles`, `hopKiteAt`, `hopGloomRow`, `hopStart`, `hopStep[state, input]`, `hopReplay[record]` | Kirakira Hop (`kernel/kirakirahop.wl`, in the release cell from build 2026.11.29-1430): the level's numbers, the isles, the Yamikaze and the Gloom, a tick, the judgement |
| `breakPaddleW`, `breakSpeed`, `breakMakeWall`, `breakStart`, `breakLaunch`, `breakOver`, `breakHit` | Block Breaker 3D: the level's numbers, the wall, a serve, the bricks touched, a hit |
| `breakStep[state, dir]`, `breakScore`, `breakReplay[record]` | Block Breaker 3D: a tick, the score, the judgement |
| `gamesAccountQ`, `gamesAccountOf`, `gamesWrongAccount` | the account guard: true only for `https://www.wolframcloud.com/obj/ccn/`; where a name resolves now; the refusal |
| `gamesKernelDeploy[]` | deploys the API at `GamesKernel`, public for execution; refuses unless signed in to `ccn` |
| `ffGamesKernelSave[]` | the release: saves the functions to `AI/freeform/ff/gameskernel/` and deploys; refuses unless signed in to `ccn` |

## 3. `kit/rng.js`: the generator

1. **`xorshift32(x)`:** one step, on an unsigned 32-bit whole number; the same sequence as the kernel's `xorshift32`, bit for bit (tested: `tests/hanoi-records.json`, `xorshift32`).
2. **`new Rng(seed)`:** a stream from a seed of 1 to 2³² − 1; `.next()` gives the next number; `.below(n)` a number from 0 to n − 1.
3. **`freshSeed()`:** a seed for free play, from the device's secure random source.

## 4. `kit/kernel.js`: talking to the CCN Cloud

1. **`callKernel(mode, data = {}, key = '')`:** one call (section 2); resolves to the reply, or to `{ok:false, unreachable:true, error}` when the CCN Cloud cannot be reached (offline, or not yet released), after at most 15 seconds.
2. **`cloudConnected()`:** true when `ping` answers.

## 5. `kit/player.js`: the player on this device

1. **`getPlayer()`:** `{key, id, nickname, adult}`, made on first use and kept in `localStorage` (`ccng.player`).
2. **`savePlayer(p)`**, **`newKey()`** (64 hexadecimal characters).
3. **`recoveryCode(key)`:** the key in eight groups of eight.
4. **`restoreFromCode(code)`:** brings a player to this device; spaces and other characters are ignored; null if the code is not valid.
5. **`register(nickname, adult)`:** calls `register` (2.2); on success keeps the identifier.

## 6. `kit/queue.js`: games kept on this device

1. **`newRecordId()`:** 32 hexadecimal characters.
2. **`enqueue(record)`:** keeps a finished game in IndexedDB (`ccng`, store `records`) as `waiting`.
3. **`listRecords()`:** every kept game, newest first, each with `status` (`waiting`, `judged` with `result` and `place`, or `refused` with `error`).
4. **`flush()`:** sends the waiting games, oldest first, each once; stops at the first that cannot reach the CCN Cloud; resolves to `{sent, waiting, unreachable}`.

## 7. `kit/rounds.js`: rounds

1. **`getRounds()`:** calls `rounds` (2.3), keeping a copy on the device; offline, gives the copy with `fromCache: true`.
2. **`getRound(id)`:** calls `round` (2.4) and keeps it, so that a round fetched once can be played offline.
3. **`getRanking(id)`:** calls `ranking` (2.6).
4. **`timeLeft(iso)`:** "4 days 23 h", or "closed".

## 8. `kit/ui.js`: shared parts of the pages

1. **`el(tag, attrs, ...children)`:** builds an element; `on…` attributes become event listeners.
2. **`footer(root)`:** release, build, credits and copyright.
3. **`cloudStatus(chip, onChange)`:** shows *Offline*, *CCN Cloud not yet connected* or *CCN Cloud connected*, checks again when the network changes, and sends waiting games when connected.
4. **`installButton(button)`:** shows the button only where the browser offers installing.
5. **`offlineReady(base)`:** registers the service worker (`sw.js`).

## 8a. `kit/character-spec.js`, `kit/character-samples.js`, `kit/character.js`: humanoid characters

1. **No call to the CCN Cloud:** the Humanoid Laboratory (`studio/`) and its characters work wholly on the device.
2. **`kit/character-spec.js`:** `FORMAT` ("ccn-character"), `FORMAT_VERSION` (1); `BODY` (each body factor's `[min, max, default, label]`), `CHOICES` (each choice's values and words), `COLOURS` (defaults), `POSE_BONES`; `blank()`, `normalise(any)` (never throws), `same(a, b)`, `toText(spec)`, `fromText(text)` → `{ok, spec}` or `{ok: false, error}`, `random(seed)`.
3. **`kit/character-samples.js`:** `SAMPLES`, ten `{id, label, spec}`.
4. **`kit/character.js`:** `BASES` (the shells, female and male, and the mannequin: files and bone roles); `loadBase(name)` → `{name, gltf, clips, height}`, loaded once; `makeCharacter(base, spec, {style})` → `{root, bones, mixer, actions, spec, apply(spec), setStyle(style), setMotion(name, fade?), setPaused(bool), paused, seek(seconds), clipLength(), update(dt), height(), base, baseHeight, exportable, exportGLB() (the shells only), dispose()}`. Details and an example: `docs/user-guide-studio.md`, section 6.

5. **`kit/character-vrm.js`** (30 November 2026): a VRM of the player's own, read with pixiv's three-vrm (MIT, `kit/three-vrm/`). `readVRM(bytes)` → `{vrm, gltf, meta, licence}` (each call a new figure; VRM 0.x turned to face +z); `licenceOf(meta)` → `{name, author, version, lines, everyone, url}` in plain words; `vrmClips(vrm)` → the shells' thirteen CC0 motions carried to the VRM's normalised humanoid bones (each key's turn taken relative to the shells' rest in world axes; the hips' path scaled to the VRM's hip height; mirrored for VRM 0.x); `vrmHeight(vrm)`; `makeFace(vrm)` → `{set(mood), blinking(on), update(dt)}` (1 December 2026: moods neutral, happy, relaxed, surprised, sad, angry from the file's own expressions, and hurt, dizzy and won for games; eased over 0.15 s; blinking by itself every 2 to 6 s unless the mood holds the eyes); `scaleVRM(vrm, holder, k)` (the size, with the outlines' widths and the spring bones' stiffness, gravity and radii scaled in step: B28; 1 December 2026); `shrinkVRM(bytes, max = 512)` → `{bytes, shrunk, before, after}` (1 December 2026: a lighter copy, each picture at most `max` pixels, the rest byte for byte; made in a worker, `kit/vrm-shrink-worker.js`, B31); `smallDevice()`; `swayWith(vrm, center)` (the hair and cloth reckoned in the space of the object carrying the figure, so a game's carrying and turning does not fling them); `makeVRMCharacter(asset, spec)`: the same API as `makeCharacter` (height, motions and pose by hand; `exportable` false; `licence`), used by `makeCharacter` for the base `'vrm'` (`loadBase('vrm')` reads the file kept on the device). `VRM_ROLES`: the kit's bone roles → the VRM's.
6. **`kit/my-character.js`** (30 November 2026): **the player's own character for the games**, kept on the device only (IndexedDB `ccn-my-character`; in memory where storage is refused), never sent. `keepVRMFile(bytes, name)`, `getVRMFile()`; `keepPlayer({kind: 'glb'|'vrm', bytes, name, height})`, `getPlayer()`, `forgetPlayer()`; **`loadMyCharacter({height})`** (made that tall in the game's units; a VRM's outlines in step) → `null` or `{kind, name, model, mixerRoot?, height, clips: {idle, run, …}, bone(role), tick(dt), licence}`: the model stands on y = 0 facing +z in metres; play its clips on an `AnimationMixer(mixerRoot || model)`; call `tick(dt)` after the mixer each frame (a VRM's whole update: humanoid, face, materials, and its swaying hair and cloth, sized with the figure and reckoned in the figure's own space; 1 December 2026); `bone(role)` finds the bones `kit/ragdoll.js` asks for by Mixamo role (a missing head top or toes made as points). **A game that lets the player run as their character** (Clown Run's **Runner**): scale the model to the game's figure, give the ragdoll `{bone: me.bone}`, and change only the look, never the rules.

## 9. `games/hanoi/hanoi-rules.js`: the rules of the Tower of Hanoi

1. **The position:** `pos[d − 1]` is the peg (0 left, 1 middle, 2 right) of disc `d`, disc 1 the smallest; the goal is every disc on peg 2 (`TARGET`).
2. **`startPosition(discs, start, seed)`:** `classic`, all on peg 0; `scrambled`, for each disc from the largest, `rng.next() % 3`, drawn again if already solved. 3 to 8 discs.
3. **`isSolved`, `topDisc`, `isLegal`, `applyMove`:** the rules of a move.
4. **`optimalMoves(pos)`:** the fewest moves to the goal; **`nextOptimalMove(pos)`:** one best move. Both are checked against a search of every position from 3 to 6 discs (`tests/hanoi-rules.test.mjs`).
5. **`score(discs, optimal, moves, solved)`:** ⌊1000 × discs × optimal ÷ moves⌋; a perfect game of 5 discs scores 5000.
6. **`replay(record)`:** the same judgement as the kernel's `hanoiReplay`, with the same reasons, word for word.

## 9a. `games/life/life-rules.js`: the rules of the Game of Life

1. **`emptyGrid(rows, cols)`**, **`fromCells(rows, cols, cells)`**, **`liveCells(grid)`**, **`population(grid)`**.
2. **`step(grid)`:** one generation, the edges wrapping; **`run(grid, steps)`:** the last board and the population after each step.
3. **`PATTERNS`:** the patterns offered for placing.

## 9b. `games/mines/mines-rules.js`: the rules of Mines

1. **`LEVELS`**, and **`paramsOk(params)`**: 5 to 30 rows and columns, 1 to rows × columns − 9 mines.
2. **`board(params, seed)`:** the mines, placed by a partial shuffle drawn with xorshift32; the numbers; the start, the square with no mine around it nearest the middle (−1 if none).
3. **`neighbours`**, **`uncover(board, open, k)`**, **`clicksNeeded(board)`** (3BV), **`score(mines, needed, clicks, solved)`**.
4. **`replay(record)`:** moves are the squares uncovered, as `[row, col]`; the same judgement and reasons as the kernel's `minesReplay`.

## 9c. `kit/puzzles.js`: checked boards kept on the device

1. **`refill(game, params, want, ask)`:** tops the pack up from `puzzles` (2.7b) when the CCN Cloud can be reached.
2. **`take(game, params)`:** one seed from the pack, or null; **`packSize(game, params)`**.

## 9d. `games/sudoku/sudoku-rules.js` and `games/nonograms/nonogram-rules.js`: the rules on the device

1. **Sudoku:** `parseGivens`, `clashes(grid)` (the squares that clash), `isSolved`, `score(empties, moves, solved)`, and `replay(record, givens)`: moves are `[row, col, digit]`, digit 0 to erase.
2. **Nonograms:** `clue(line)`, `matches(grid, clues)`, `filledCount`, `score(n, filled, moves, solved)`, and `replay(record, clues)`: moves are `[row, col, 1 or 0]`.
3. **Neither ever holds a solution:** with exactly one solution, a grid that breaks no rule, or matches every clue, is it.

## 9d2. `games/doubles/doubles-rules.js` and `games/snake/snake-rules.js`

1. **Doubles:** `slide(board, dir)` (`{board, gained, moved}`), `spawn(board, rng)`, `start(seed)`, `isOver(board)`, and `replay(record)`: moves are 0 up, 1 right, 2 down, 3 left; a move that changes nothing is refused; the result also gives `best`, the largest tile; `solved` means no move is left.
2. **Snake:** `start(params, seed)`, `placeFood`, `isTurn(state, dir)`, `step(state, turn)`, and `replay(record)`: moves are `[tick, direction]`, ticks rising; `record.ticks` is how many ticks were played (at most 20 000); a tick after the game ended is refused.

## 9d3. `games/tangram/tangram-rules.js`

1. **Units and coordinates:** the small triangle's legs are √2; every coordinate is c + d·√2⁄2, kept as `[c, d]`; a point is `[[c, d], [c, d]]`.
2. **`CANONICAL`**, **`turn(corner, k, flip)`**, **`place(move)`**: a move is `[piece, k, flip, c1, d1, c2, d2]`, pieces 0 and 1 large triangles, 2 the middle triangle, 3 the square, 4 and 5 small triangles, 6 the parallelogram; `k` eighths of a full turn; `flip` for the parallelogram only.
3. **`snapPoints(polygons)`:** the corners and the lattice points along the edges, to snap to.
4. **`fills(placements, outline)`:** the approximate check, to notice the end; **`replay(record, outline)`:** the last placement of each piece counts; score 7000 ÷ placements when filled.
5. **The exact check is the CCN Cloud's alone** (`tgFillsQ`).

## 9d4. `games/ringtower/ringtower-rules.js`: the rules of Ring Tower

1. **Units:** 30 ticks a second; angles are whole numbers, 36 000 to a full turn (hundredths of a degree); the cannon's line is angle 0.
2. **`start(params, seed)`:** level 1 to 20; 20 + 5 × level rings, each needing two hits with chance min(40, 5 × (level − 1)) in 100, else one, and one of six colours; then the guard: 1 to 4 arcs (one more every six levels), each 30 to 50 degrees wide, spread evenly round with a little drawn offset; the speed, 1.2 + 0.12 × level degrees a tick plus up to 0.6 more drawn; the starting angle; and from level 3 the tick of the first reversal (2 to 6 seconds in). Everything is drawn from the seed with xorshift32, in this order.
3. **`guardCovers(state)`**, **`canFire(state)`** (at most one shot every 4 ticks).
4. **`step(state, fire)`:** one tick, in this order: the tick counts on; the guard turns; it reverses if this is the tick drawn (and the next reversal is drawn, 2 to 6 seconds on); the shots arriving now (6 ticks after firing) each take one hit off the top ring, unless the guard covers the line, which ends the game; then a new shot is fired if asked.
5. **`score(state)`:** 10 for each ring that fell; clearing the tower adds 1000, and 1000 less a third of the ticks taken (never below 0).
6. **`replay(record)`:** moves are the ticks at which shots were fired, rising, at least 4 apart; `record.ticks` is how many ticks were played (at most 30 000). The reasons: `cleared`, `hit the guard`, `stopped`, or why the record was refused (`bad parameters`, `no moves`, `tick t after the game ended`, `illegal move at i`). `optimal` is the hits the tower needs. The kernel's `ringReplay` is the same, statement for statement.

## 9d4b. `games/skystack/skystack-rules.js`: the rules of Sky Stack

1. **Units:** 30 ticks a second; the first slab is 1000 by 1000 units; a sliding slab goes up to 1500 units either side of the top slab and turns back there (`REACH`). The top slab is `[x0, x1, z0, z1]`; `axis` 0 slides along x, 1 along z; `pos` is the sliding slab's offset from the top slab.
2. **`start(params, seed)`:** params is `{}`; draws the colour the stack begins with, then the first slab.
3. **The next slab** (after each kept drop): the other axis; a side drawn from the seed; speed 40 units a tick, 2 more for every 4 slabs up to 40 more, and 0 to 9 more drawn from the seed.
4. **`step(state, drop)`:** one tick: the slab slides (and turns back at the ends); then, if dropped, it lands: within 15 units of exact counts as exact (a perfect drop) and nothing is cut; otherwise the overhang is cut (`cut`: `from`, `to`), or, with no overlap, the game ends.
5. **`score(state)`:** 10 for each slab kept, 5 more for each perfect drop.
6. **`replay(record)`:** moves are the ticks of the drops, strictly rising; `record.ticks` at most 30 000; the result also gives `height` and `perfects`; the reasons: `missed`, `stopped`, or why the record was refused. `solved` is never true: a stack has no end. The kernel's `skyReplay` is the same, statement for statement.

## 9d4c. `games/spiraldrop/spiraldrop-rules.js`: the rules of Spiral Drop

1. **Units:** 30 ticks a second; angles 36 000 to a turn; each platform 24 parts of 15 degrees (`SECTOR`, 1500); heights in units, 1000 between platforms (`GAP`), counted downward from the ball's start; the ball stays at angle 0, facing the player.
2. **`start(params, seed)`:** level 1 to 20; 8 + level platforms; the gap 4 parts, 3 from level 8, 2 from level 15, at the start of each platform's parts; for each platform, drawn in this order: its offset (where its part 0 begins), then (from the second platform) the number of red parts, min(8, ⌊level ÷ 2⌋ + 0 or 1), then each red part's place among the rest (a place drawn twice stays one red part).
3. **`partUnder(state, i)`:** 0 solid, 1 gap, 2 red; **`turnOk(d)`:** a whole number, not 0, at most `MAX_TURN` (1800) either way.
4. **`step(state, turn)`:** one tick: the tower turns; the falling speed grows by 6 (`GRAVITY`), at most 120 (`MAX_FALL`); if the ball reaches the next platform's height falling: through the gap (the run grows, 10 × run points); or, after a run of 3 (`SMASH`), the platform is smashed (50 points, a bounce, the run ends); or on red, the game ends; or a bounce, upward at 100 (`BOUNCE`), the run ends. Reaching the base after the last platform clears the level (500 points). `event` names what happened in the tick.
5. **`score(state)`:** the points, and for clearing, max(0, 500 − ⌊ticks ÷ 6⌋) more.
6. **`replay(record)`:** moves are `[tick, turn]`, ticks strictly rising; `record.ticks` at most 30 000; reasons `cleared`, `landed on red`, `stopped`, or why the record was refused; `optimal` is the number of platforms. The kernel's `spiralReplay` is the same, statement for statement.

## 9d4d. `games/neonslope/neonslope-rules.js`: the rules of Neon Slope

1. **Units:** 30 ticks a second; the track from −1000 to 1000 across (`HALF`); rows 4000 apart along it (`ROW`); the ball's radius 120.
2. **`speedAt(tick)`:** 200 units a tick, 2 more each second, at most 600; **`sideAt(v)`:** the sideways speed while steering, 15 % of the forward speed (30 to 90).
3. **Rows, drawn from the seed in order, one by one as the ball nears them (`row(state, i)`):** the first 4 are empty. Each later row keeps a safe window free, centred at c, half-width max(260, 460 − 20 × level) where level is ⌊i ÷ 8⌋ up to 10; c moves by a draw of −500 to 500 from the last row's (kept on the track). Then a kind, 0 to 9: 0 a rest; from 7 − ⌊level ÷ 3⌋ up, a wall with only the window open; 4 and up to that, a block on each side; below 4, one block, on a side drawn next. A block is 200 plus up to 300 + 40 × level units wide (as much as fits), at a drawn place on its side. `centres` keeps each row's window centre.
4. **Reach:** between two rows the ball can steer more than 500 units even at its fastest, so every window can be reached from the last.
5. **`step(state, steer)`:** a new steer (−1, 0 or 1) takes effect; the ball moves sideways (held on the track) then forward; crossing a row, it is out if it overlaps a block (`x + RADIUS > a` and `x − RADIUS < b`).
6. **`score(state)`:** ⌊z ÷ 100⌋. **`replay(record)`:** moves are `[tick, steer]`, ticks strictly rising; `record.ticks` at most 30 000; reasons `hit a block`, `stopped`, or why the record was refused; the result also gives `rows`. The kernel's `neonReplay` is the same, statement for statement.

## 9d4e. `games/tiltmaze/tiltmaze-rules.js`: the rules of Tilt Maze

1. **Units:** 30 ticks a second; a cell is 1000 units; the marble's radius 220; the tilt two whole numbers, −100 to 100 (the page sends steps of 10).
2. **`makeMaze(level, seed)`:** n = min(15, 6 + ⌈level ÷ 2⌉) cells a side; a depth-first walk from cell (0, 0), each next cell drawn from the unvisited neighbours (in the order up, right, down, left), opening the wall it crosses: a tree, so one way only between any two cells. Then the way from start (0, 0) to goal (n − 1, n − 1); then min(24, level + ⌊level ÷ 3⌋) holes drawn from the other cells, never the two next to the start.
3. **`vWall(m, r, j)`, `hWall(m, i, c)`:** a wall on the vertical line x = j × 1000 in row r, or the horizontal line y = i × 1000 in column c; the outer edges are walls.
4. **`step(state, tilt)`:** a new tilt takes effect; each speed gains tilt × 8 ÷ 100, keeps 94 hundredths, at most 160 a tick (`tdiv`: division toward zero, written out so that both languages agree); the marble moves along x, then y. Its footprint, the square of side 440 round its centre, never overlaps a wall: a move stops at the first wall line it would cross in a row (or column) the footprint spans, or at the end of a wall inside its span (a corner post), and the speed turns back, keeping 40 hundredths. Then the goal (centre within 350 of the goal cell's) or a hole (within 300): a fall puts the marble back at the start, at rest.
5. **`score(state)`:** for the goal, 1000 + max(0, 3000 − ⌊ticks ÷ 3⌋ − 200 × falls). **`replay(record)`:** moves are `[tick, tx, ty]`, ticks strictly rising; `record.ticks` at most 30 000; reasons `reached the goal`, `stopped`, or why the record was refused; `optimal` is the number of cells on the way; the result also gives `falls`. The kernel's `tiltReplay` is the same, statement for statement.

## 9d4f. `games/skyflyer/skyflyer-rules.js`: the rules of Sky Flyer

1. **Units:** 30 ticks a second; x across (−3000 to 3000), y up (300 to 3000; the sea at 0), z along the course; 30 rings 6000 apart; the steer two whole numbers, −100 to 100 (the page sends steps of 10).
2. **The level's numbers:** `speedOf` 180 + 8 × level along the course a tick; `ringRadius` 520 − 10 × level; `driftOf` 400 + 15 × level, the most a ring moves from the last on each axis.
3. **`start(params, seed)`:** the rings drawn in order from the seed, each moving from the last by a draw of −drift to drift across and then up, held 600 inside the sides and 400 inside the bottom and top; the plane at (0, 1500), level.
4. **`step(state, steer)`:** a new steer takes effect; each sideways speed eases a quarter of the way toward steer × 60 ÷ 100 (`tdiv`, toward zero); the plane moves (held inside the sky) and on by the level's speed; on reaching the next ring's z it is through if its distance from the ring's centre is at most the ring's radius less 100 (the plane): 100 + 20 × (the run before it) points, 50 more within a third of that distance; otherwise a miss, and the run ends. After the 30th ring the flight is over.
5. **`replay(record)`:** moves are `[tick, sx, sy]`, ticks strictly rising; `record.ticks` at most 30 000; `solved` when all 30 rings were flown through; the reason `n of 30 rings`, `stopped`, or why the record was refused; the result also gives `passed`. The kernel's `skyflyReplay` is the same, statement for statement.

## 9d4g. `games/blockbreaker/blockbreaker-rules.js`: the rules of Block Breaker 3D

1. **Units:** 30 ticks a second; the field 8000 wide and 10000 high (the floor below 0); the ball's radius 120; the paddle's top at 600; `DIRS`, eight ways up in thousandths (150°, 135°, 120°, 105°, 75°, 60°, 45°, 30°).
2. **The level's numbers:** `paddleWidth` 1800 − 40 × level; `speedOf` 110 + 3 × level; `rowsOf` min(10, 6 + ⌊level ÷ 4⌋).
3. **`makeWall(level, seed)`:** row by row from the top (each row 420 lower, bricks 800 × 360), five bricks drawn and mirrored: for each, three draws: present if the first is below min(100, 78 + level); strength 1, plus 1 if the second is below 8 × level, plus 1 if the third is below 4 × level.
4. **`step(state, dir)`:** a new way (−1, 0, 1) takes effect; the paddle moves 160 a tick (held on the field); a resting ball rides it, and is served after 30 ticks, alternately in directions 4 and 3. A moving ball moves along x (off the side walls, then off the first brick it overlaps, which is hit), then along y (off the ceiling, then a brick, then the paddle, crossed from above: the part k = ⌊8 × (x − left end) ÷ width⌋, 0 to 7, sends it off in `DIRS[k]`). The ball's square of side 240 never overlaps a brick. A ball below the floor is lost; with none left the game is over; with no bricks left it is cleared.
5. **`score(state)`:** 10 a hit, 40 more a brick broken; for clearing, 1000 + 500 × balls left + max(0, 2000 − ⌊ticks ÷ 6⌋). **`replay(record)`:** moves are `[tick, dir]`, ticks strictly rising; `record.ticks` at most 30 000; reasons `cleared`, `no balls left`, `stopped`, or why the record was refused; `optimal` is the number of bricks; the result also gives `broken`. The kernel's `breakReplay` is the same, statement for statement.

## 9d4j. `games/fluidmaze/fluidmaze-rules.js`: the rules of Fluid Maze

1. **Units:** 30 ticks a second; the box is a grid of squares, a maze cell 14 squares (13 open, then a wall line), side G = 14 n + 1; each square `WALL` (−1), `DRAIN` (−2), `EMPTY` (0), or a drop of water (its number, 1 up). The tilt is two whole numbers, −100 to 100 (the page sends steps of 10).
2. **The level's numbers:** `sizeOf` min(9, 4 + ⌈level ÷ 3⌉) cells a side; `poolOf` 11 + ⌊level ÷ 2⌋ rows of water; `limitOf` 30 × (100 − 2 × level) ticks (98 seconds at level 1, 60 at level 20).
3. **`makeGrid(level, seed)`:** the maze by the same depth-first walk as Tilt Maze; then the four corner cells (0, 0) to (1, 1) opened into one room, with the post at its middle; the drain the 7 × 7 squares at the middle of the far cell (`DRAIN_AT` 4, `DRAIN_SIZE` 7).
4. **`start(params, seed)`:** the pool fills the room's top `poolOf` rows (27 squares wide), the drops numbered row by row.
5. **`step(state, tilt)`:** a new tilt takes effect. The pull on each axis is 1 for a tilt of 25 or more, −1 for −25 or less, else 0; with no pull nothing moves. Otherwise one pass, two when the larger tilt is 70 or more. A pass takes the drops furthest along the pull first (ties by their square's number); each moves at most one square, trying in turn straight along the pull (one of `DIRS`, the eight directions 45° apart), then the two 45° either side, then the two 90° either side; the side tried first is the one after the pull when (tick + x + y) is odd, else the one before. A square with a wall or a drop is refused, and so is a slantwise move with a wall on either square beside it (water cannot squeeze through a corner). A sideways move is made only onto a square the drop can then fall from (the next square along the pull is empty or the drain), or, for a drop on the surface, toward a lower place along the surface within `REACH` (12) squares (`lower`): so the surface levels out and then lies still. **Sticking:** while the larger tilt is below `BREAK` (70), a drop with another beside it does not step aside (slantwise or sideways) onto a square with no drop beside it; straight along the pull, and onto the drain, it always may. At 70 or steeper the drops break off freely. **Spreading (`spread`):** with no pull (a level box), every other tick, the drops listed in the order of their squares, each with 3 or more drops round it, may step one square (right, down, left, up, from a turn set by the tick and the square) onto an empty square or the drain with at least 2 other drops round it but fewer than round it now: a heap slumps and widens into a looser puddle, and comes to rest (each move lowers the number of touching pairs). A drop moving onto the drain is drained. With every drop drained, or the time used up, the game is over.
6. **`score(state)`:** 10 for each drop drained; when nine tenths or more is drained (`enough`), also ⌊(ticks allowed − ticks played) ÷ 3⌋. **`replay(record)`:** moves are `[tick, tx, ty]`, ticks strictly rising; `record.ticks` at most the time allowed (the player may stop at any time); `solved` is nine tenths or more drained; reasons `all drained`, `nine tenths drained`, `stopped`, or why the record was refused; `optimal` is the number of drops; the result also gives `drained`. The kernel's `fluidReplay` (`kernel/fluidmaze.wl`, in the release cell from build 2026.11.29-1430) is the same, statement for statement; its two inner loops, a pass and the spreading, are compiled (`fluidPassC`, `fluidSpreadC`, to the Wolfram virtual machine). Checked on 29 November 2026: the same results on all 38 recorded games; the slowest whole game replays in 1.1 seconds.

## 9d4i. `games/kirakirahop/kirakirahop-rules.js`: the rules of Kirakira Hop

1. **Units:** 30 ticks a second; x across, −3200 to 3200 (`EDGE`); rows of islands one after another; the input two whole numbers, steer −100 to 100 (the page sends steps of 10) and go, 0 or 1 (hop forward).
2. **The level's numbers:** `rowsOf` 20 + 2 × level rows before Hidamari Meadow; `widthOf` max(700, 1500 − 30 × level) (plus a draw of 0 to 400 for each island); `kiteChance` min(45, 10 + 2 × level) per cent of rows, from the 3rd, with a Yamikaze; `gloomPace` max(26, 50 − level) ticks for the Gloom to swallow a row.
3. **`makeIsles(level, seed)`:** row 0 is the start island (centre 0, width 2400). For each row: 1 to 3 islands (a draw); the first (the main island) within 2200 across of the last row's first, held within −2600 to 2600; the others anywhere in −2600 to 2600; each island's width; a Shizuku flower three times in ten; then, from row 3, a Yamikaze with a chance of `kiteChance`: its `period` 60 to 120 ticks each way and its `phase`. Row n + 1 is Hidamari Meadow, the whole width.
4. **`kiteAt(isles, k, t)`:** the Yamikaze of row k sweeps from −2800 to 2800 and back: u = (t + phase) mod 2·period; −2800 + ⌊5600 u ÷ period⌋ on the way out, 2800 − ⌊5600 (u − period) ÷ period⌋ on the way back. **`gloomRow(level, t)`:** −2 before tick 150 (`GRACE`), then −2 + ⌊(t − 150) ÷ gloomPace⌋.
5. **`step(state, input)`:** a new input takes effect. A dizzy creature (30 ticks, `DIZZY`) waits, then takes off. Otherwise it moves across by steer × 120 ÷ 100 (`tdiv`, toward zero), held within the edges; at the end of its bounce (16 ticks in place, `BOUNCE`; 24 forward, `HOP`) it lands: on the first island of the target row whose half-width covers it, unless the row's Yamikaze is within 700 (`KITE_REACH`) across, a catch; on no island, a fall. A fall or a catch costs a heart and puts the creature, dizzy, on the main island of the row it left. A landing on a new row scores 100; on a flower not yet gathered, 50; in Hidamari Meadow it is safe: 2000 + 500 × hearts + max(0, 2000 − ⌊ticks ÷ 3⌋). Then it takes off again: forward if go is 1, else in place. With no hearts left, or the Gloom on or past its row, the game is over.
6. **`replay(record)`:** moves are `[tick, steer, go]`, ticks strictly rising; `record.ticks` at most 18 000; `solved` when safe in Hidamari Meadow; reasons `safe in Hidamari Meadow`, `fell`, `caught by a Yamikaze`, `caught by the Gloom`, `stopped`, or why the record was refused; `optimal` is the number of rows to the meadow; the result also gives `rows` and `flowers`. The kernel's `hopReplay` (`kernel/kirakirahop.wl`, in the release cell from build 2026.11.29-1430) is the same, statement for statement. Checked on 29 November 2026: the same results on all 38 recorded games.
7. **`creatures3d.js`:** Mochi and Onigiri in 3D, from CCN Voices' design (its `docs/creatures.md` and `web/creatures.js`): their colours and features, and their six voices (nya, squeak, boing, pop, yawn, purr) made with Web Audio at the same pitches (Mochi × 1.15, Onigiri × 0.85), soft and seldom, following the ♪ Sound switch. `makeCreature(kind)`, `setDizzy(c, on)`, `voice(c, kind, gap)`.

## 9d4k. `games/crumple/crumple-rules.js`: the rules of Crumple Crossing

1. **The model.** Each car is a lattice of 7 × 3 × 3 point masses along its length, height and width (`NX`, `NY`, `NZ`), every two nodes of a cell joined by a beam: 28 pairs a cell, 916 beams and 151 nodes a car with its parts and hubs. The lattice follows the car's roof line (`top`, seven heights from the rear). It is solved by extended position-based dynamics (XPBD) in `SUBSTEPS` = 20 small steps a tick (`DT` = 1/600 second), one pass over the beams a step, with damping of each beam's stretching speed (12 % a step).
2. **The metal.** Every beam is elastic and plastic, by zone (`ZONES`): the end cells are crumple zones (k 2.0 MN/m, yield strain 0.8 %), the cabin a safety cell (3.0 MN/m, 3 %), the roof between (2.4 MN/m, 1.6 %). Past its yield a beam's rest length flows to follow, so the dent stays; the energy taken is the beam's force at yield × the flow; the beam grows stiffer by `harden` × the plastic strain (up to 4 ×), so a fold resists more as it goes; squeezed it folds to a third of its length (`MIN_FOLD`) and no shorter; stretched past `tear` it tears. A truck's or a bus's frame is `stiff` times stiffer and stronger.
3. **The parts** (`PARTS`): the front and rear bumpers, the bonnet, the tailgate, and the right and left doors, each with its own nodes and beams, welded to the frame by zero-length links. A weld breaks when the force through it passes its limit (hinge side and latch side, in newtons); a door's latch gives first and it swings on its hinges; with every weld broken the part is off and flies free.
4. **The wheels.** Each hangs on a hub node by five plastic links to the frame (`ZONES.hub`); a link snaps at `HUB_BREAK` × `stiff` newtons; with all five gone the wheel is off. Tyres grip by friction (μ 0.9) within a friction circle; the engine (`A` × (1 − v ÷ `vmax`)), the brakes and the steering (the front wheels' angle's sine 0.5 × steer ÷ 8 ÷ (1 + v² ÷ 900), turning a step a tick) act through them only.
5. **The world.** The road is y = 0 (metal scraping it slides with μ 0.55); walls and the pillar are immovable, the train (6 carriages, 24 m/s, every 16 seconds) is immovable and carries what it strikes; cars meet node against node (radius 0.32, the floor's 0.2), only where their boxes overlap. A parked car that stands still for a second sleeps until something comes near.
6. **`start(params, seed)`:** params `{scene, car}`: scene 1 to 5 (`SCENES`: level crossing, concrete wall, pile-up, the pillar, head-on), car one of `CAR_KEYS` (`sports`, `suv`, `firetruck`, `bus`; `CARS` gives each one's size, mass, wheels, engine and stiffness). The player starts at z = −150, heading +z. From the seed (xorshift32): the train's timing; the six parked cars' kinds and places; the oncoming fire truck's place across the road.
7. **`step(state, throttle, steer)`:** throttle 1 drive, 0 coast, −1 brake (and reverse once stopped); steer 1 left, 0 straight, −1 right; `null` for no change. Then 20 small steps; the tick's events (`crush` with its energy, `tear`, `weld`, `off` with the part, `wheel`) are in `state.events`. **`stop(state)`** ends a run. **`carFrame(state, car)`** gives a car's forward direction, centre and speed.
8. **`damage(state)`:** `{kJ, parts, wheels}` over every car; **`score(state)`** is kJ + 300 × parts + 400 × wheels. **`replay(record)`:** moves are `[tick, throttle, steer]`, ticks strictly rising, none after `record.ticks`, at most 900 (30 seconds); the result `{valid, score, reason, kJ, parts, wheels, impact, ticks}`, `impact` being the player's speed in km/h at the first heavy contact. Only +, −, ×, ÷ and √ are used, in a fixed order, so every engine replays a record to the same number.
10. **Modes** (`MODES`; params `{mode, …}`, `mode` absent meaning practice): `practice` (`{scene, car}`, items 6 to 8, 30 seconds, 20 small steps a tick), `race` and `monster` (`{mode, car}`, the car the track's own: `sports` or `monster`; at most `RACE_TICKS`, 210 seconds; `RACE_SUBSTEPS` = 12 small steps a tick, for six cars at once). `maxTicks(params)` gives the limit.
11. **Tracks** (`TRACKS`, `track(id)`): a closed Catmull–Rom curve through points [x, z, height], sampled about every 2 metres (`x`, `z`, `y`, unit tangent `tx`, `tz`, `ds`, distance `s`, length `len`), its road `halfW` either side, walled. `vsafe` at each sample is the bend's safe speed, √(μ g R), R the radius through samples 4 either side. `rampHeight(T, along)` adds launch ramps `[start, up, flat, down, height]`; `onTrack(T, x, z, c)` finds a point's place from the sample it was near last: `{c, along, lat, h}` (the road's height there). Every node is held up by the road and in by the walls (`trackContact`, with no allocation). The Sunset Circuit: 2.0 km, heights 0 to 15 m, 16 m wide, μ 0.95, two laps, five rivals. The Monster Bowl: 0.65 km of dirt, 18 m wide, μ 0.65, three ramps, two pairs of flattened wrecks on the right half, two laps, three rivals.
12. **The monster truck** (`CARS.monster`): 5.5 m long, frame 1.3 to 3.6 m high, 5 tonnes, 66-inch (0.84 m radius) tyres of 290 kg each at ±1.28 m, 3.5 m wheelbase, 10 m/s² and 44 m/s (about 100 mph), a frame 4 × as stiff as a car's, and its own long-travel suspension (`hub`: k 0.4 MN/m, yield 30 %, 260 kN to tear a link). The wrecks (`junk`): sports cars flattened to 0.7 m, 1.8 tonnes.
13. **The rivals** (`drive`, once a tick): aim at the road 9 + 0.55 v metres ahead on their own line across it (`lane`, ±45 % of the half-width); brake when faster than the slowest safe speed within braking distance × their `skill` (0.86 to 0.97); ram the player when he is ahead within 8 + 16 × `mean` metres and they are above 8 m/s; stuck two seconds, back off a second and a half. Tyres grip only while their hub touches something (`W.touch`: the road, a wall, another car), so a truck climbs a wreck and drives on it.
14. **Races** (`race`, once a tick): a lap counts crossing the start line forwards (taken back crossing it backwards); a car that has done the laps is placed; a car is **wrecked** (out) with two wheels off, past `WRECK_J_PER_KG` = 360 J/kg of crushed metal, or unable to move for 8 seconds. The run ends when the player finishes, is wrecked, or time runs out. `standings(s)`: finishers in order, then the racing by laps and distance, the wrecked last. **The race score:** a point a kilojoule of damage done to the other cars, 300 a part and 400 a wheel off them, 800 a rival wrecked, and the place (6000, 4000, 2500, 1500, 1000, 600, 300). `replay` gives `place` too.
15. **Arithmetic:** still only +, −, ×, ÷ and √ (the tracks are sampled with them), and the collision grid hashes with 32-bit integer multiplication (`Math.imul`), exact everywhere.
16. **The page's camera and sound** (29 November 2026, 22:38; drawing only, not in records): the three camera places (chase, side, above) are swung by the free look `{yaw, pitch, zoom}`, the camera's offset from the car turned round it and up (pitch kept between 0.06 and 1.5 rad, at least 1.2 m above the car's floor) and scaled (3.5 to 80 m); a drag on the canvas swings it (0.008 rad per pixel across, 0.006 up), the wheel or a pinch zooms, a double-click, double-tap or C resets it; the canvas takes `touch-action: none`. The engine is `engineSound()`, a tone; the stands are grey slopes, with no crowd.
9. **The CCN Cloud's replay** (`crumpleReplay`) is not yet written: the kernel's rules for this game are to be the same, statement for statement, and `tests/crumple-records.json` holds the runs both must agree on. Until then Crumple Crossing is free play, and no round is created for it.

## 9d4l. `games/twistcube/twistcube-rules.js`: the rules of Twist Cube

Turn-based, no ticks (3 December 2026: its page added; the rules, the recorded games and the kernel's `twistReplay` were already in place).

1. **The cube:** `solved(n)` for n = 2 or 3: 6n² stickers `{pos, normal, colour}`, small cubes' centres at -(n-1) … n-1 in steps of 2, a sticker one further out along its facing; `colour` is the index of its face in `FACES` = U, D, R, L, F, B (`AXIS` gives each face's outward axis).
2. **A move:** a face letter alone (a quarter turn clockwise, seen from outside), with `'` (anticlockwise) or `2` (a half turn); `parse(m)` gives `{face, quarters}` or null; `inverse(m)`. `turn(cube, m)` turns the outer layer (stickers with pos · axis ≥ n-1) by the quarter turn v → u(u·v) − u×v.
3. **`scramble(n, seed)`:** `SCRAMBLE[n]` moves (11, 20) from the seed, never the same face twice running, more if those leave it solved. `start(params, seed)`.
4. **`replay(record)`:** at most `MAX_MOVES` (2000) moves, none after the cube is solved, each a legal move: `{valid, solved, moves, optimal, score, reason}`; `optimal` is the scramble's length. **`score(moves, solved)`:** 1000 + max(0, 1000 − 5 × moves) when solved, else 0.
5. **The page** (`twistcube.js`): each turn is animated (the layer's small cubes and stickers turned about the face's axis, clockwise being a negative angle about the outward axis), then the whole cube is drawn again from the rules' stickers. A tap on a sticker turns its face; ↺ mode, a right click or Shift, anticlockwise; the face buttons; the keys U, D, R, L, F, B. `<body data-recorder-key="none">` frees R from the recorder (`kit/recorder.js`). Undo plays the inverse of the last move, as a move. New cube, Undo and End game ignore clicks for half a second after a game starts (see 9d4m, 6).

## 9d4m. `games/busylanes/busylanes-rules.js`: the rules of Busy Lanes

Ticks, 30 a second (3 December 2026; the road crossing of the planned order). The kernel's `busyReplay` is in `kernel/busylanes.wl`, to be placed in the release cell.

1. **Units:** places in thousandths of a cell (`CELL` 1000); the board's columns -`W` … `W` (4); time in ticks; at most `MAX_TICKS` (18000, ten minutes).
2. **Rows,** drawn from the seed in order as far as needed (`AHEAD` 20 beyond the hopper), so they depend on the seed only: rows 0 and 1 bare grass; then, difficulty d = min(10, ⌊r/15⌋), a draw of 0 to 99: under 45 a **road** (way ±1, speed 35 + 6d + 0…19 per tick, 2 or 3 cars, one more from d = 6, each 1 or 2 cells long, spaced over `WRAP` 18 cells), under 70 a **river** (way ±1, speed 25 + 4d + 0…14, 3 logs of 2 to 3.5 cells, 2 from d = 7), else **grass** (each column a tree at 16 in 100, at most 3).
3. **`placeAt(lane, off, t)`:** a car's or log's centre at tick t, off + way · speed · t, brought into -9000 … 9000: worked out from t directly, never stepped. `snap(x)`: the nearest cell's centre, half-way up (⌊(x + 500)/1000⌋ · 1000).
4. **`step(s, d)`:** d = 1 forward, 2 right, 3 back, 4 left, 0 none. A hop sideways moves a cell (from the snapped place, except on a river); forward or back changes row (snapped, unless onto a river); not off the board, not behind row 0, nor more than `BACK` (3) behind the furthest; not into a tree. Then: on a river, off every log is **river**, on one the hopper is carried (past ±4.5 cells: **carried**); on a road, within half a car and `HALF` (0.3 cell) of a car's centre is **car**; `SLOW` (300 ticks) without getting further is **slow**.
5. **`replay(record)`:** moves `[tick, d]`, ticks increasing, at most one a tick, none after the end: `{valid, solved, moves, optimal, score, reason, best, hops}`; **score** 10 × the furthest row.
6. **The page** (`busylanes.js`): cars and logs drawn at tick + the fraction of a tick; hops drawn as 0.13 s arcs; a hop at most every 4 ticks on the page (`HOP_GAP`; the rules allow one a tick); the CCN tile is the hopper. Pause and End game ignore clicks for half a second after a game starts (a phone's first tap, which brings full-screen play and moves the buttons, once ended the game).
7. **Records:** `tools/make_busylanes_records.mjs` (a bot planning two hops ahead) writes `tests/busylanes-records.json` (37 games); `tests/busylanes-rules.test.mjs`. The kernel's replay agreed on all 37 (Wolfram 15.0 on the owner's Mac, pure functions only, 3 December 2026).

## 9d5. `kit/k3d.js`: the shared 3D parts

1. **`THREE`:** three.js r186, vendored in `kit/three/` (its README names the release and the licence).
2. **`PALETTE`:** CCN's colours, and six piece colours told apart also with colour-blindness.
3. **`stage(canvas, {fov, background, aspect})`:** a WebGL renderer, scene, lights and camera, resizing with the page; `ok` is false when the device cannot draw 3D, and the page says so. Since 29 November 2026, for bold colours: a sun of 2.6 and a sky light of 1.0 (shaping rather than whitening), neutral tone mapping, and `PALETTE.pieces` at full strength; `kit/ccng.css` draws every game's canvas with saturation 1.6 and contrast 1.1.
4. **`TickClock(tps, onTick, onDraw)`:** reads `performance.now()` each frame and runs the rules at a fixed number of ticks a second whatever the device's speed, catching up at most 8 ticks after a slow frame, and draws in between with `alpha`, how far play is towards the next tick. `start()`, `stop()`, `running`.
5. **`holdInput(target, keys)`:** `held()`, and `taps()`, the presses begun since it was last asked, so that a quick tap between two ticks is not lost.
6. **`bursts(scene)`:** pieces that fly and fall, for show only; **`toRadians(a, full)`**.

## 9d6. `kit/sound.js`: the sounds

Every sound is made in code with the browser's Web Audio: there are no sound files, so the games stay small and play offline with sound. Sounds are for the player only. They decide nothing, are not in records, and the CCN Cloud never hears them.

| Call | What it does |
|---|---|
| `play(name, k)` | Plays a named sound. `k` (0 to 1) is its strength; for `chime` it is the step up the scale (a streak). The same sound is not repeated within 35 ms. Silent until the player's first touch or key (browsers require it), and when the switch is off. |
| `loop(kind)` | A continuous sound, `'roll'` (a rolling marble) or `'wind'`. Returns `{ set(level), stop() }`; `level` 0 to 1 sets its loudness and pitch. |
| `engineSound()` | An engine: two sawtooth voices an octave apart through a soft low-pass, quiet. Returns `{ set(revs, load), stop() }`; `revs` 0 to 1 sets the pitch (38 to 158 Hz), `load` 0 to 1 (the throttle) opens the filter. Crumple Crossing's engine since 29 November 2026 (the `'roll'` hiss it had was no good). |
| `soundOn()` | Whether sound is on. |
| `soundStream()` | The game's sound as a `MediaStream`, for recording (3 December 2026): the master gain also goes, digitally, to a `MediaStreamDestination` (made on the first call), so a recording carries exactly what the player hears and never the microphone. `null` while the switch is off or without Web Audio. Used by `kit/recorder.js`. |
| `soundSwitch()` | Adds the "♪ Sound on/off" button to the game's score row (`.hud`), or to the page. The choice is kept on the device (`localStorage` key `ccng.sound`). |

## 9d4h. `games/clownrun/clownrun-rules.js`: the rules of Clown Run

1. **Units:** 30 ticks a second; the glaze laid out flat: x round the ring, 0 to 180 000, wrapping round (`wrapD`, the short way, −90 000 < d ≤ 90 000); y across, −16 000 (inner side) to 16 000 (outer side). The clown's radius 900, a sprinkle's 600. `DIRS`: standing, then eight ways, 1 ahead (x falling) turning to the right; 240 a tick straight, 170 diagonally. `isqrt`, the whole-number square root; `tdiv`, division toward zero.
2. **The level's numbers:** `crawlSpeed` min(200, 80 + 4 × level + 4 × ⌊tick ÷ 450⌋); `restOf` 50 − level (a hopper's rest); `hopperPercent` min(45, 3 + 2 × level); `capOf` min(20, 4 + ⌊level ÷ 2⌋ + ⌊tick ÷ 900⌋) awake at once; `intervalOf` max(25, 160 − 5 × level − 8 × ⌊tick ÷ 600⌋) ticks between wakings.
3. **`start(params, seed)`:** the clown at (0, 0), standing, three lives; the first waking at tick 30.
4. **`step(state, dir)`:** a new way takes effect; the clown runs (held inside the glaze). At a waking tick, when fewer than the cap are awake, four draws: ahead or behind; how far round (12 000 to 45 000 from the clown); where across (within 1000 of the edges); hopper or crawler. A sprinkle wriggles 36 ticks harmless, then: a crawler moves toward the clown by the crawl speed (`toward`: by sp × d ÷ |d|, `tdiv`, or onto the target when nearer); a hopper rests, then leaps 520 a tick for at most 14 ticks at where the clown was. Then, in order: two moving sprinkles within 1200 of each other both pop (100 points); a moving sprinkle within 1500 of the clown sticks, unless he is dizzy; each stuck sprinkle's fuse (40 ticks) burns, and at 0 it explodes: a life lost, dizzy for 75 ticks, every sprinkle within 5000 popped (25 points each, the stuck ones none). Then 1 point every third tick; at tick 5400 the round is survived: 500 and 250 a life left.
4a. **The jump** (29 November 2026, 17:40): the move 9 (`JUMP`) starts a jump when he is on the glaze and his wait is over, and otherwise does nothing; it keeps his way. For `JUMP_TICKS` (16) he is in the air (`air`), and nothing sticks to him; on landing he must wait `JUMP_WAIT` (45) ticks (`jumpWait`). Crashes, fuses and explosions go on as ever. Records made before the jump stay valid.
5. **`replay(record)`:** moves are `[tick, dir]`, dir 0 to 8 (a way) or 9 (a jump), ticks strictly rising; `record.ticks` at most 5400; reasons `survived`, `caught`, `stopped`, or why the record was refused; `optimal` is the round's 5400 ticks; the result also gives `lives` and `popped`. The kernel's `clownReplay` (`kernel/clownrun.wl`) is the same, statement for statement.

6. **The page (`clownrun.js`), drawing only:** the clown is `kit/models/xbot.glb` with its own clips (idle, run), dressed by `costume()`, a shader that paints the skin from its rest-pose place, and by meshes fixed to its bones; a clown of simple shapes stands in if the model cannot be loaded. The camera (`cam`: yaw, pitch, dist) follows him and is moved by two fingers, the right mouse button, the wheel, and Q E R F Z X C; the way of running is the screen's way turned by the camera's yaw, then the nearest of the eight.

The sounds: `hit` (a solid knock), `break` (a brittle break), `bounce`, `tick`, `pop`, `chime`, `whoosh`, `fire` (the cannon), `crash`, `fall`, `win`, `lose`, `swish`.

Where each game plays them: Ring Tower (fire, hit, break, crash, win); Sky Stack (hit and a small break for a cut, chime climbing with the streak for a perfect drop, crash for a miss); Spiral Drop (bounce, whoosh and chime through gaps, break for a smash, crash, win); Neon Slope (whoosh past each row of blocks, chime every 25 rows, crash); Tilt Maze (hit against walls by speed, a rolling loop, fall, win); Sky Flyer (wind loop, chime through rings, pop for the centre, win or lose); Block Breaker 3D (bounce on the paddle, tick on walls, hit and break on bricks, swish for a serve, fall, lose, win); Clown Run (tick as a sprinkle wakes and as a fuse burns, whoosh for a leap, pop for a crash, hit for a sticking, crash for an explosion, win or lose); Snake (pop, crash); Doubles (pop for a merge, lose); Hanoi (tick, hit, win); Mines (tick, crash, win); Sudoku, Nonograms, Tangram (tick or hit, win). Life and Fluid Maze have no sounds (Fluid Maze's are being reworked). Two more sounds serve the water: `gurgle` and `drip`; and `loop('water')`.

## 9e. `kit/play-common.js`: parts of the game pages

1. **`showRounds(game, box, describe, onPlay, name)`**, **`playRound(id, box, onPlay)`**, **`askToRegister()`**, **`showMine(game, box, describe)`**.

## 9f. `kit/update.js`: the Update button

1. **What it is for** (ccn-hoshino-and-colleagues, `common/app-delivery.md`, 7): an installed app on a phone is usually resumed, not restarted, so it can run an old release for days; the button fetches the newest release at any time, without uninstalling. `footer()` (`kit/ui.js`) calls `installUpdate()`, so every page that has the footer has the button; Hill Walk calls it itself.
2. **`installUpdate()`:** puts a button `#ccn-update`, labelled **Update**, at the end of the page's `.ccng-top` header (or fixed at the top right of a page without one); checks for a new release now, whenever the page is brought back to the screen, and every 30 minutes.
3. **`reinstall()`**, on a click: on a `file:` page it explains that a web address is needed; while `busy()` it asks the player to pause or finish first; it fetches the page with `?ccng-net=<time>` past every cache (`sw.js` lets such requests through to the network), and **offline changes nothing** (*No connection: the app was not changed*); online it deletes the caches whose names begin `ccng-` (`CACHE_PREFIX`), unregisters the site's service worker, fetches again (`cache: 'reload'`) every file of the site the page has loaded, the page itself and `sw.js`, and reloads with `?reinstall=<time>`, which the module removes from the address bar as the new page starts.
4. **Kept:** local storage and IndexedDB (the player, the key, settings, kept games); only the app's files are replaced.
5. **`busy()`:** true while any `TickClock` (`kit/k3d.js`) is running (`globalThis.__ccngRunning`) or `flush()` (`kit/queue.js`) is sending games (`globalThis.__ccngSending`).
6. **`checkForUpdate()`:** fetches the site's `sw.js` past every cache and compares its `BUILD` with `APP_BUILD`; when they differ the button reads **Update now** (class `ccng-update-new`, orange) and the service worker is asked to update. Never reloads by itself. Returns whether a newer build is there.
6a. **The version always said** (owner, 29 November 2026, 15:07): `checkForUpdate()` now reads the site's `kit/version.js` (its `RELEASE` and `APP_BUILD`, past every cache; `sw.js`'s `BUILD` if that fails). When a newer release is found, a notice gives *A new release is ready*, its version string, build number and date, once for each new build; the button's title gives the new and the running release. After an update, a notice for ten seconds gives *Updated*, the version string, build number and date now running, and the build it replaced (kept in `sessionStorage` across the reload as `ccng-update-from`), or *Already the newest*. `versionLine(release, build)` gives "CCNG 1.0a1 · build 2026.11.29-1508 · 29 November 2026, 15:08 UTC".
7. **`buildDate(build)`:** a stamp `2026.11.29-1432` as *29 November 2026, 14:32 UTC*; the footer shows the release, the build and that date.

## 9g. `kit/playmode.js`: full-screen play

1. **`installPlayMode()`** (called by `footer()` in `kit/ui.js`): finds the card that holds the game (`section#play`, or the card round `#stage-wrap`, `#board` or `canvas#scene`), marks it `.ccng-play-card`, puts **⛶ Full screen** in its first row and **↩ Page** in it for leaving; listens for `ccng-run` (sent by `TickClock.start()`), and, on a touch device, for the first click or touch (`pointerup`, after 350 ms) on `#go`, `#start`, `#board`, `#grid`, `#stage-wrap`, a canvas, an SVG or a grid.
2. **`enterPlayMode()`**: adds `ccng-play` to `<html>` (the look in `kit/ccng.css`), asks for `requestFullscreen` where it exists, and sends `resize`; **`exitPlayMode(byHand)`** presses the card's Pause button if one shows, takes the class away, leaves the browser's full screen, sends `resize` and scrolls to the card; by hand, it does not come back by itself on that page. **`inPlayMode()`** says whether it is on.
3. **`stage()`** (`kit/k3d.js`) takes the canvas's own height in full-screen play, so the 3D picture fills the screen; otherwise it keeps its aspect.

## 9h. `kit/controls.js`: controls common to every game

1. **`installCommonKeys()`** (called by `footer()`): P, in the capture phase, presses the play card's Pause button, or its Go on, Resume or Run button when paused, and stops the key there; it never presses Start or Run again.
2. **`actionGestures(el, onAction)`**: on the element (in the capture phase), a quick tap (`QUICK` 260 ms, `SLOP` 10 px) of the right button, the right button pressed and let go while the left is held (it comes as a `pointermove` with `button` 2), a side button (3, 4; their `mouseup` and `auxclick` defaults prevented, so the browser does not go back), or a second touch pointer, each call `onAction()`. It returns `isActionPointer(id)`. Clown Run's jump uses it; its camera keeps the drags.

## 9h2. `kit/recorder.js`: recording a game (CCN Three Recorder)

Added 3 December 2026 (the owner, 01:41: "now we like to add this Three Recorder to CCN games").

1. **`installRecorder()`** (called by `footer()`, so on every page; a page whose game uses R gives `<body data-recorder-key="none">` and the recorder has no key there; returns the recorder's controls, or `null`): finds the game's canvas (the first of `canvas#scene`, `canvas#board`, `canvas#torus3d`; none on Sudoku, Nonograms, Mines, Doubles, Hanoi, Tangram, which are drawn in HTML) and, where the browser can record a canvas (`captureStream`), links `kit/three-recorder/ccn-three-recorder.css` and attaches the CCN Three Recorder with `attachThreeRecorder({ canvas, name: 'ccng-<game>', audio: soundStream, parent: body, style: false, films: false, folded: true, key: 'r', onFile })`, then keeps it over the canvas's top-right corner (`followCanvas`). The controls are also `window.ccngRecorder`.
2. **What the player sees:** a red ● (and +) floating over the top-right corner of the game's picture (the owner, 3 December 2026, 02:33), half-transparent; it follows the picture as the page scrolls, resizes or goes full screen, sits below anything a game lays along the picture's top edge, and stays at the screen's edge when the picture is scrolled away (`.ccnsr.ccng-recorder.on-scene` in `kit/ccng.css`, placed by `followCanvas` in `kit/recorder.js`); ● starts, ■ 0:12 stops and saves `ccng-<game>-YYYY-MM-DD-HHMMSS.mp4` (Chrome, Edge, Safari) or `.webm` (Firefox) to the downloads; + opens a small strip below the ● (the owner, 02:41: the full panel hid a quarter of the scene): the status line and, once a file is made, ⤓ Save again; the ● stays Record and Stop. The key **R** starts and stops (not in fields; Tangram's R, which turns a piece, is on a page without a canvas, so no recorder there).
3. **Live only:** the games are played, not drawn from time alone, so the recorder's exact films (`renderAt`) are off (`films: false`).
4. **Nothing else changes:** recording reads the canvas and the sound; it does not touch the rules, the clock, the records or the kernel. `kit/update.js`'s `busy()` waits for a recording to end. Each file saved is noted in the 🛡 Report (`noteSaved(file, bytes)` in `kit/session-audit.js`, "downloads (a recording the player made)").
5. **The recorder itself:** `kit/three-recorder/` holds `ccn-three-recorder.js` and `.css` copied unchanged from GitHub ccn-scene-recorder (CCN Three Recorder 1.0a8; change them there, then copy). Its manual, one page per call: https://lossofgenerality.github.io/ccn-scene-recorder/docs/man/html/
6. **Tested** (3 December 2026, headless Chrome, under each page's own security policy): recordings on all 14 pages with a canvas (13 games and Learn's torus), each with H.264 video and the game's sound (Opus), and each listed in the 🛡 Report; the player-safety audit passed.
7. **Started before the game moves** (B32, 3 December 2026): a game waiting to start draws nothing, so its canvas gives no frames, and Firefox writes nothing until the first. The recorder then keeps recording and says "Recording, but nothing has been drawn yet: the recording begins when the scene moves"; once the game starts, it records.

## 9i. `kit/ragdoll.js`: a ragdoll for a humanoid

1. **`makeRagdoll(model, holder, opts)`** for a Mixamo-boned model (the X Bot, any Mixamo character): eighteen points on its bones (hips, chest, head, shoulders, elbows, hands, hips of the legs, knees, feet, toes), sticks of fixed length between them and braces across the chest and the pelvis, joints that never fold flat; Verlet steps of 1/120 s, twelve passes of the sticks. After each step the bones are turned to lie along the points (the hips and the chest by a whole frame of two directions, the limbs and the head by aiming), so the skinned body and everything fixed to its bones follow. It works in the holder's own space: a holder that moves carries him along. Options: `height`; `gravity(p, out)` and `ground(p, r)` (a game's own world: Clown Run gives the donut's surface and a pull towards the middle of the dough); `friction`, `bounce`. Methods: `start({ push, spin })`, `update(dt)` (after the mixer), `release(seconds)` (the animation takes him back, blending), `stop()`, `hips()`; `active`, `lying`.
2. **When:** `ragdollOnLoss(mode, lives, left)`: `'every'` life lost, the `'last'` only, or `'auto'`: every life lost for a game of nine lives or more (a cat's, a zombie's), otherwise the last. `ragdollMode(fallback)` reads `?ragdoll=every|last|auto` from the address, for trying the modes.
2a. **Any rig** (30 November 2026): `makeRagdoll(model, holder, {bone})` with `bone(role)` returning the bone for a Mixamo role (`Hips`, `Spine2`, `Head`, `HeadTop_End`, `LeftArm` …); `kit/my-character.js` gives one for the shells and VRMs.
3. **The look only:** nothing in it touches the rules, the records, the replays or the kernel. Clown Run (three lives) uses `'auto'`: the last blast throws him; with `?ragdoll=every` each blast throws him and he gets up as his dizziness ends.

## 10. Tests

1. **`node tests/hanoi-rules.test.mjs`:** the JavaScript rules against search, and the 43 recorded games.
2. **`node tests/life-mines-rules.test.mjs`:** Life's known behaviour and 13 recorded cases; 12 Mines boards and 76 recorded games.
3. **`node tests/sudoku-nonogram-rules.test.mjs`:** 42 Sudoku and 36 Nonogram games on puzzles made by the kernel (`tests/sn-puzzles.json`).
4. **`node tests/doubles-snake-rules.test.mjs`:** a known slide and tick, 20 Doubles and 35 Snake games.
5. **`node tests/tangram-rules.test.mjs`:** 64 placements and 44 Tangram games, on silhouettes made by the kernel (`tests/tg-puzzles.json`).
6. **`node tests/ringtower-rules.test.mjs`:** the guard's edges, and 39 Ring Tower games on every level, by a careful, a patient and a careless test player (`tools/make_ringtower_records.mjs`).
7. **`node tests/skystack-rules.test.mjs`:** a cut, a perfect drop, a miss and the turn at the end by hand, and 35 Sky Stack games by a careful, a shaky and a careless test player (`tools/make_skystack_records.mjs`).
8. **`node tests/spiraldrop-rules.test.mjs`:** the part under the ball at its edges, a fall through, a bounce, a red landing, a run and its smash, the base, the turns allowed by hand; and 40 Spiral Drop games on every level by a careful, a slow and a careless test player (`tools/make_spiraldrop_records.mjs`).
9. **`node tests/neonslope-rules.test.mjs`:** every row of 300 seeds × 400 rows keeps its window free and within 500 of the last; the reach; three crossings by hand; 28 runs by a careful, a late and a careless test player (`tools/make_neonslope_records.mjs`).
10. **`node tests/tiltmaze-rules.test.mjs`:** 60 mazes are trees with no hole on the way or by the start, and the marble, tilted at random for 3000 ticks in each, never passes through a wall; a fall and the goal by hand; 36 games on 8 levels by a careful, a shaky and a careless test player (`tools/make_tiltmaze_records.mjs`).
11. **`node tests/skyflyer-rules.test.mjs`:** 400 courses with every ring within the drift of the last and inside the sky; the reach at levels 1 and 20; the middle, the edge and a miss by hand; 34 flights on 6 levels by a careful, a sloppy and a careless test pilot (`tools/make_skyflyer_records.mjs`).
12. **`node tests/blockbreaker-rules.test.mjs`:** 80 walls symmetric, played at random for 4000 ticks each with the ball never inside a brick or out of the field; the paddle's eight parts by hand; 34 games on 6 levels by a careful, a clumsy and a careless test player (`tools/make_blockbreaker_records.mjs`).
12a. **`node tests/clownrun-rules.test.mjs`:** the square root and the short way round; 200 games at random with the clown and every sprinkle on the glaze, never more than the cap awake, and every sprinkle waking at least 12 000 from the clown; a crash, a sticking and its explosion, the dizzy spell, a hopper's leap and the round's end by hand; 41 games on 6 levels by a careful, a hasty, a careless and a still test player (`tools/make_clownrun_records.mjs`). Checked on 29 November 2026 in the Wolfram Language (pure computation, no cloud): `clownReplay` gives the same results on five recorded games, a whole round among them.
12b. **`node tests/crumple-rules.test.mjs`:** four cars standing three seconds undamaged with their wheels on the road; reaching 100 km/h (a truck or a bus, half its top speed) within 6.5 seconds and never past its top speed; into the wall at full speed and at about 30 km/h: the metal never takes more energy than the car brought, the hard crash does over four times the damage of the soft, the soft takes nothing off and the hard does; a weaving run into the train, played and replayed, gives the same score; 52 recorded runs (`tools/make_crumple_records.mjs`), including refused records.
13. **`node tests/fluidmaze-rules.test.mjs`:** 40 mazes with every open square reachable from the pool; tilted at random for 1200 ticks each, water is never made or lost, never on a wall, never further than the passes allow, never through a corner; a slight tilt moving nothing, a full one moving the pool, a drop onto the drain by hand; 38 games on 8 levels by a careful (looking ahead), a hasty and a careless test player (`tools/make_fluidmaze_records.mjs`, `tools/fluid_bot.mjs`).
14. **`node tests/kirakirahop-rules.test.mjs`:** 400 sets of isles with every main island within reach of the last and every Yamikaze inside its sweep and never on the first two rows; a fall, a flower, a catch and the Gloom by hand; 38 games on 8 levels by a careful, a hasty and a careless test player (`tools/make_kirakirahop_records.mjs`, `tools/hop_bot.mjs`).
15. **`tests/GamesKernelTests.nb`:** run in a separate `wolframscript` with every cloud function blocked (section 2 of `kernel/README.md`): the kernel's rules on every recorded game and case above and on the generator, the no-guess check, that Sudoku puzzles are solvable by reasoning alone, a Mines round from creation to ranking, a Sudoku round giving its puzzle but never its solution, a Snake round, the same Tangram corners for every piece, turn and flip and the same judgement of every recorded Tangram game (now exact), a Tangram round giving its outline but never its solution, the same judgement of every recorded Ring Tower, Sky Stack and Spiral Drop game, the account guard's refusals, the same judgement of every recorded Twist Cube game, Neon Slope run, Tilt Maze game, Sky Flyer flight and Block Breaker game, the cube's laws, that the block held, and the tests of every call against a store held in memory: 70 results. Last run 29 November 2026, 01:34: all true.

---
© Computational Classnotes · CC BY-NC-SA 4.0
