# CCN Casual Games

*Updated 29 November 2026, 15:30 (Europe/Dublin).*

CCN's own versions of well-known mobile and browser games, 2D and 3D, played in the browser and installable on phones as a web app, with every internal operation in the CCN Cloud. For games from other studios, only how a game plays is followed; the art, names and characters are CCN's own. Traditional games free of anyone's rights are made in full.

## State

1. **Release:** CCNG 1.0a1, built and tested; the kernel awaits the account `ccn` (30 November or 1 December 2026).
1a. **Humanoid Laboratory** (29 November 2026), on the same site and in the same installable app, at `studio/`: humanoid characters made from ten samples or from scratch, on a real rigged figure (a 67-bone skeleton, motion-captured clips), reshaped on its bones, dressed and posed, in 3D, with a 2D reference sheet and 2D sprite sheets; each character is a small JSON description that the games build with `kit/character.js`. Guide: [`docs/user-guide-studio.md`](docs/user-guide-studio.md). **From 29 November 2026, 22:31, it starts from a shell:** a plain human body, female or male, with a generic face (Quaternius' Universal Base Characters, CC0) and thirteen CC0 motions; the body sculpted and accessories added, and the whole character exported as a `.glb` for any 3D program.
2. **Games:** the Tower of Hanoi, the Game of Life, Mines, Sudoku, Nonograms, Doubles, Snake, Tangram, and the 3D games Ring Tower, Sky Stack, Spiral Drop, Neon Slope, Tilt Maze, Sky Flyer, Block Breaker 3D, Clown Run, Crumple Crossing, Twist Cube and Busy Lanes, in the browser and installable on phones and computers, playable offline.
2a. **Recording a game** (3 December 2026): every game drawn on a canvas (the 3D games, Life, Snake, Fluid Maze, Kirakira Hop and Learn's torus) has a red ● floating over the corner of the game's picture (or the key R) that records the game as it is played, with its own sound and never the microphone, into a video in the player's downloads: the CCN Three Recorder (`kit/recorder.js`, `kit/three-recorder/`; [`docs/api.md`](docs/api.md), 9h2).
3. **Documents** (each also as `.pdf`):
   3.1. [`docs/user-guide-hanoi.md`](docs/user-guide-hanoi.md), [`docs/user-guide-fluidmaze.md`](docs/user-guide-fluidmaze.md), [`docs/user-guide-kirakirahop.md`](docs/user-guide-kirakirahop.md), [`docs/user-guide-life.md`](docs/user-guide-life.md), [`docs/user-guide-mines.md`](docs/user-guide-mines.md), [`docs/user-guide-sudoku.md`](docs/user-guide-sudoku.md), [`docs/user-guide-nonograms.md`](docs/user-guide-nonograms.md), [`docs/user-guide-doubles.md`](docs/user-guide-doubles.md), [`docs/user-guide-snake.md`](docs/user-guide-snake.md), [`docs/user-guide-tangram.md`](docs/user-guide-tangram.md), [`docs/user-guide-ringtower.md`](docs/user-guide-ringtower.md), [`docs/user-guide-skystack.md`](docs/user-guide-skystack.md), [`docs/user-guide-spiraldrop.md`](docs/user-guide-spiraldrop.md), [`docs/user-guide-neonslope.md`](docs/user-guide-neonslope.md), [`docs/user-guide-tiltmaze.md`](docs/user-guide-tiltmaze.md), [`docs/user-guide-skyflyer.md`](docs/user-guide-skyflyer.md), [`docs/user-guide-blockbreaker.md`](docs/user-guide-blockbreaker.md), [`docs/user-guide-crumple.md`](docs/user-guide-crumple.md), [`docs/user-guide-clownrun.md`](docs/user-guide-clownrun.md), [`docs/user-guide-twistcube.md`](docs/user-guide-twistcube.md), [`docs/user-guide-busylanes.md`](docs/user-guide-busylanes.md): for players;\
   3.0. [`docs/user-guide-studio.md`](docs/user-guide-studio.md): the Humanoid Laboratory, for players and for game makers (the description and the builder);\
   3.1a. [`docs/story-clownrun.md`](docs/story-clownrun.md): *The Last Engagement of Mr Bartholomew Pip*, the story of Clown Run;\
   3.1b. [`docs/mobile.md`](docs/mobile.md): installing on phones, tablets and computers, and the **Update** button on every page;\
   3.2. [`docs/organisers-guide.md`](docs/organisers-guide.md): for the owner and the finalist judges;\
   3.3. [`docs/api.md`](docs/api.md): every call of the kernel and of the pages;\
   3.4. [`docs/competitions.md`](docs/competitions.md): the approved design of rankings and competitions;\
   3.5. [`kernel/README.md`](kernel/README.md): releasing and testing the kernel;\
   3.6. [`releases/CCNG-1.0a1.md`](releases/CCNG-1.0a1.md): what the release holds.
4. **Screenshots:** `docs/screenshots/`, for iPhone, Pixel and desktop.

## Layout

1. `index.html`, `ranking.html`, `manifest.webmanifest`, `sw.js`, `icons/`: the site and the installable app.
2. `kit/`: the shared code (the recorder: `kit/recorder.js`, and `kit/three-recorder/` from GitHub ccn-scene-recorder); the kernel's address is the one line in `kit/config.js`. The 3D games share `kit/k3d.js` and three.js r186 (with its glTF loader; Crumple Crossing's bundled as `kit/three/GLTFLoader.min.js`), kept in `kit/three/` so that nothing loads from other sites.
3. `games/hanoi/`, `games/life/`, `games/mines/`, `games/sudoku/`, `games/nonograms/`, `games/doubles/`, `games/snake/`, `games/tangram/`, `games/ringtower/`, `games/skystack/`, `games/spiraldrop/`, `games/neonslope/`, `games/tiltmaze/`, `games/fluidmaze/`, `games/kirakirahop/`, `games/skyflyer/`, `games/blockbreaker/`, `games/crumple/` (with its open-source vehicle models in `games/crumple/models/`), `games/clownrun/`, `games/twistcube/`, `games/busylanes/`: the games; each one's rules in its `*-rules.js`, the same as the kernel's.
3b. `bugs/`: every bug met in the project and its fix, one file each (where, what was seen, how found, cause, fix, check, commit), with an index (`bugs/README.md`) and all of them in `bugs/all-bugs.pdf`.
3a. `studio/`: the Humanoid Laboratory; its shared parts in `kit/`: `character-spec.js` (the description: values, ranges, `normalise`), `character-samples.js` (the ten samples) and `character.js` (the builder: proportions on the bones, thickness and clothes in the shaders, things fixed to the bones), tested by `tests/character-spec.test.mjs`.
4. `admin/`: the organisers' and judges' page.
5. `kernel/ff_gameskernel.nb`: GamesKernel, for the CCN Cloud; `kernel/clownrun.wl`: Clown Run's replay, to be placed in it; `tests/`: the tests of both halves.
6. `tools/`: `stamp_build.py` (the build stamp), `make_hanoi_records.mjs`, `make_life_mines_records.mjs` , `make_sudoku_nonogram_records.mjs` , `make_doubles_snake_records.mjs`, `make_tangram_records.mjs` `make_ringtower_records.mjs`, `make_skystack_records.mjs`, `make_spiraldrop_records.mjs`, `make_neonslope_records.mjs`, `make_tiltmaze_records.mjs`, `make_fluidmaze_records.mjs` and `fluid_bot.mjs`, `make_kirakirahop_records.mjs` and `hop_bot.mjs`, `make_skyflyer_records.mjs`, `make_blockbreaker_records.mjs`, `make_crumple_records.mjs`, `make_clownrun_records.mjs` and `make_busylanes_records.mjs` (the recorded games).
7. `labs/hillwalk/`: **Hill Walk**, a test animation outside the release: animated 3D characters (a CC0 robot by Quaternius; Soldier and X Bot from Mixamo) walking, running and jumping (W, A, S, D, Space) over generated hills; see its `README.md`. `kit/three/addons/` holds three.js r186's `GLTFLoader` for it.

## Publishing

The site is plain files: GitHub Pages from the repository's root serves it as it is.

## The order of games

1. Logic classics with no characters: the Tower of Hanoi, the Game of Life, Minesweeper, Sudoku, Nonograms, a sliding-number game, Snake, Tangram.
2. Simple arcade games, under CCN names; the 3D games first: Ring Tower, Sky Stack (the stacking tower), Spiral Drop (the helix drop), then the twisting cube (Twist Cube, 3 December 2026), the road crossing (Busy Lanes, 3 December 2026), the three-lane runner, and the robot to program with Pyon and the Free Form language.
3. Small board games against the CCN Cloud: Reversi, Nine men's morris, Mancala and Oware, Draughts, Hnefatafl, Backgammon.
4. Cards and tiles: Klondike, FreeCell, Mahjong solitaire.
5. The large boards: Xiangqi, Shogi, Chess, Go.
6. Mechanic-led games with light art.
7. Last: games needing CCN characters, stories, worlds or management.

---
By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
AI System Programming Laboratory

© Computational Classnotes · CC BY-NC-SA 4.0
