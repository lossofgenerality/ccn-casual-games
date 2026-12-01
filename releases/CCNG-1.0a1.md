# CCNG 1.0a1

*The first alpha of CCN Casual Games. Internal: the commits behind this version. Updated 29 November 2026, 01:29 (Europe/Dublin).*

## 1. What it holds

1. **The kit** (`kit/`): the generator, the player, the queue of games kept offline, the client of GamesKernel, the shared look, the service worker and the app manifest.
2. **The Tower of Hanoi** (`games/hanoi/`): free play, rounds, hints from the CCN Cloud.
3. **The Game of Life** (`games/life/`): the board, patterns, and runs far ahead in the CCN Cloud (`lifeRun`).
4. **Mines** (`games/mines/`): three levels, boards checked by the CCN Cloud to need no guessing and kept for offline play (`puzzles`), rounds.
5. **Sudoku** and **Nonograms** (`games/sudoku/`, `games/nonograms/`): puzzles made only by the CCN Cloud, solvable by reasoning alone, kept for offline play; the device never holds a solution.
6. **Doubles** (CCN's sliding-number game) and **Snake** (`games/doubles/`, `games/snake/`): played on the device; Snake in ticks, every turn recorded with its tick; both replayed by the CCN Cloud.
7. **Tangram** (`games/tangram/`): the classic square, and silhouettes built by the CCN Cloud from seeds; exact placements; the CCN Cloud's exact check, in the Wolfram Language.
8. **Ring Tower** (`games/ringtower/`), the first 3D game, and the shared 3D kit (`kit/k3d.js`, three.js r186 in `kit/three/`): 20 levels; the tower and guard drawn from the seed; every shot recorded by its tick and replayed by the CCN Cloud.
9. **Sky Stack** (`games/skystack/`), the stacking tower: each slab dropped on the last, the overhang cut away; every drop recorded by its tick and replayed by the CCN Cloud.
10. **Spiral Drop** (`games/spiraldrop/`), the helix drop: 20 levels of platforms drawn from the seed; every turn of the tower recorded with its tick and replayed by the CCN Cloud.
11. **Neon Slope** (`games/neonslope/`): an endless glowing track; rows drawn from the seed, each with a safe window within reach of the last; every change of steering recorded with its tick and replayed by the CCN Cloud.
12. **Tilt Maze** (`games/tiltmaze/`): a wooden maze drawn from the seed, holes off the one way through; the marble's footprint never crosses a wall; every change of tilt recorded with its tick and replayed by the CCN Cloud.
13. **Sky Flyer** (`games/skyflyer/`): a paper plane through 30 rings at sunset, each ring within reach of the last; every change of steering recorded with its tick and replayed by the CCN Cloud.
14. **Block Breaker 3D** (`games/blockbreaker/`): a symmetric wall drawn from the seed, a paddle of eight parts to aim with, three balls; every change of the paddle's way recorded with its tick and replayed by the CCN Cloud. Its name to be checked by the solicitor with the others.
15. **Crumple Crossing** (`games/crumple/`): soft-body cars of plastic steel beams that dent, fold and tear, with bumpers, bonnets, doors and wheels that come off; five scenes (a level crossing with a train, a concrete wall, a pile-up, a pillar, a head-on with a fire truck); four open-source vehicles (a sports car, an SUV, a fire truck and a bus, `games/crumple/models/README.md`). Every change of the controls recorded with its tick; the CCN Cloud's replay (`crumpleReplay`) is still to be written, so it is free play for now. Its name to be checked by the solicitor with the others.
15. **Fluid Maze** (`games/fluidmaze/`): a maze box with a pool of water in one corner; the water is a grid of drops that pours, pools and levels; tilt it into the drain. Every change of tilt recorded with its tick; the CCN Cloud's replay `fluidReplay` is in the kernel from build 2026.11.29-1430 (tested; not yet released to `ccn`).
16. **Kirakira Hop** (`games/kirakirahop/`): Mochi and Onigiri, the kawaii cats of CCN Voices, in 3D, bouncing across the Kirakira Isles to Hidamari Meadow, past the Yamikaze and ahead of the Gloom; low-poly Puffcap trees, Spiral ferns and Shizuku crystal flowers; the creatures' own voices. Every input recorded with its tick; the CCN Cloud's replay `hopReplay` is in the kernel from build 2026.11.29-1430 (tested; not yet released to `ccn`). Its name to be checked by the solicitor with the others.
17. **Clown Run** (`games/clownrun/`): a classic circus clown runs round the glazed top of a great donut, away from living sprinkles that wake from the seed, crawl or leap after him, stick and explode; two that collide both pop. Three lives, a round of three minutes. Every change of direction recorded with its tick; the CCN Cloud's replay (`clownReplay`, `kernel/clownrun.wl`) agrees with the page's on recorded games and is still to be placed in the kernel's cell. Its name to be checked by the solicitor with the others. Revised at 15:20: the clown a real human figure (X Bot from Mixamo, dressed as a clown in code, `kit/models/`), a free camera that follows him and turns, tilts and zooms, and the living sprinkles faceless rods like giant bacteria. At 17:40: **the jump** (the Jump button, Space or J): half a second in the air, when nothing sticks, then a wait of a second and a half; recorded as a move of its own (9). `kernel/clownrun.wl` has it and agrees with the page on recorded games with jumps; **the kernel's release cell still has the replay without the jump, so until it is placed again the CCN Cloud refuses a run with a jump in it.**
17a. **Bold colours** (all games, 29 November 2026, 15:20): the 3D stage lit by a strong sun and a dimmer sky light with neutral tone mapping, the shared six colours at full strength, and every game's picture drawn more saturated and with more contrast (`kit/k3d.js`, `kit/ccng.css`).
18. **Sound** (`kit/sound.js`): every sound made in code with Web Audio, with a switch on each game.
19. **The ranking page** and **the organisers' and judges' page** (`ranking.html`, `admin/`).
20. **The kernel** `kernel/ff_gameskernel.nb` (cell `2d4649c9-5dce-4111-986a-f96fd288a5b1`), and its tests.

## 2. State

1. **Built and tested** on 28 November 2026; **not yet released** in the CCN Cloud: the account `ccn` is to be ready on 30 November or 1 December 2026.
2. **Not yet in this release:** calls per player per hour (the design's section 9.3 names them; each call is already limited in size, time and memory).

## 3. Commits

| Commit | What |
|---|---|
| `9d5e3c5` | the competition design, for approval |
| `3df0c07` | the kit, the Tower of Hanoi, the kernel and its tests, the organisers' page, documentation and screenshots |

| `cb0d87c` | the commit behind the release, in this file |
| `a03b43f` | "the CCN Cloud" throughout |
| `34d8a46` | the Game of Life and Mines; the kernel's `lifeRun` and `puzzles`; "the CCN Cloud" in the pages' own words |

| `da87e43` | Sudoku and Nonograms; the kernel's puzzles for them; the shared page parts |

| `4b8ee23` | Doubles and Snake |

| `6a3d054` | Tangram |

| `7db666e` | Ring Tower and the 3D kit |

| `3bf93c0` | Sky Stack |

| `b292f0e` | Spiral Drop |

21. **The Update button** (29 November 2026, 14:35; `kit/update.js`, `docs/mobile.md`): on every page, in the header, always there; reinstalls the app inside itself on the player's click (offline it changes nothing; the player's data is kept; never during a running game); looks for a new release by itself and then reads *Update now*; the footer shows the build and its date. By the rule of ccn-hoshino-and-colleagues, `common/app-delivery.md`, 7. At 15:15: the version string, build number and date said when a new release is found and after every update (owner's word, 15:07).
22. **Full-screen play** (29 November 2026, 17:20; `kit/playmode.js`, `docs/mobile.md`): on a phone every game, 2D and 3D, fills the screen as soon as it starts; **⛶ Full screen** on every device; **↩ Page** back to the page, the game paused. Later the same day: going on with the game brings full screen back after **↩ Page**; the arrow larger and the button a thumb's size.
23. **Controls common to every game** (29 November 2026, 17:55; `kit/controls.js`, `docs/mobile.md`): P pauses and goes on in every game; a game's main action also from a quick right click (also while the left button steers), the mouse's side buttons, and a quick tap of a second finger. Snake's paused button reads Go on.
24. **The ragdoll** (29 November 2026, 19:45; `kit/ragdoll.js`): the humanoid falls as a ragdoll when he dies, thrown by the blast onto the glaze; a kit option, `every`, `last` or `auto` (every life lost for nine lives or more, otherwise the last). Clown Run: the last; `?ragdoll=every` to see every life lost. The same evening, 21:30: Clown Run's picture on the home page drawn anew in its bright colours (the hot-pink glaze, a hopper and a blast), with the game's own 3D clown in it, running, rendered from the game (`games/clownrun/cover-clown.png`).
25. **Player safety** (29 November 2026, 22:03; `PLAYER-SAFETY.md`, `safety.html`): a code audit (no trackers, cookies, beacons, other servers, eval, camera, microphone, location, clipboard reading, fingerprinting, notifications or file access; a strict Content Security Policy on every page), a live check of every page with its network I/O and disk I/O, a byte-for-byte rebuild of three.js from npm, and a release manifest (SHA-256 of every served file, one Merkle root) for a ledger; all run in public by the GitHub Action `player-safety`. Hill Walk given its Content Security Policy. A "Safety and privacy" link in every page's footer.
26. **Learn: the donut and the bacterium** (29 November 2026, 22:11; `learn/torus/`): the torus in four levels (from about 12 to the first year at university: a circle spun round a circle; Pappus's volume and area; parametric and implicit equations, normals and the game's coordinates; the first fundamental form, Gaussian curvature and Gauss–Bonnet, checked in the Wolfram Language), with a live 3D window (R, r, a point, its tangents and normal, curvature colours, the clown's band) and the torus laid flat; and the flagellum: its biology, the game's tail animation in JavaScript and the same in the Wolfram Language (the joints agree to six decimal places), and a second 3D window comparing it with a real bacterium's turning helices. Linked from Clown Run and the home page.
27. **The Humanoid Laboratory** (first named the Character Studio; 29 November 2026, 15:31, renamed 16:50; `studio/`, `kit/character-spec.js`, `kit/character-samples.js`, `kit/character.js`, `docs/user-guide-studio.md`, `tests/character-spec.test.mjs`): humanoid characters from ten samples or from scratch on the rigged X Bot, in 3D with a 2D sheet and sprite sheets; on the home page under *Make*, and offline; no call to the CCN Cloud.
28. **Crumple Crossing: the races** (29 November 2026, 22:15): the five scenes kept as Practice; the **Circuit race** (a sports car against five evil rivals who race and ram, two laps of the 2 km Sunset Circuit over hills at golden hour) and the **Monster race** (monster trucks, CCN's own model to Monster Jam's measure, against three rivals round the dirt of the Monster Bowl, over ramps and flattened wrecks); every car breaks by the same physics; warmer light, glossier paint, shadows, a minimap. At 22:38: the crowds taken out of the stands (now plain grey slopes, on the Sunset Circuit and round the Monster Bowl); **a free camera** (drag to swing it round the car and up or down, wheel or pinch to zoom, double-click, double-tap or C to reset; it follows the car through the bends); and the hiss in the background, which was a noise loop standing for the engine, replaced by a quiet engine tone that rises with the speed and the throttle (`engineSound()` in `kit/sound.js`), silent once the car is wrecked. At 22:58: **WASD fixed** (bug B23): the driving keys work whatever button or menu has the focus, and by key place too (ZQSD on French keyboards).
29. **The Humanoid Laboratory starts from a shell** (29 November 2026, 22:31; `kit/character.js`, `kit/character-spec.js`, `kit/character-samples.js`, `studio/`, `kit/models/shell-female.glb`, `shell-male.glb`, `shell-motions.json`, `kit/three/addons/exporters/GLTFExporter.js`): two CC0 shells (Quaternius' Universal Base Characters, female and male) and thirteen CC0 motions (the Universal Animation Library) as bases beside the mannequin, every rig reached through bone roles; on a shell, the body sculpted (the twelve sliders, with no joint opening), the skin's tone, and the accessories carried to its own head, chest, hips, hands, feet and eyes; its face left as it is; a character on a shell exported as a whole `.glb` (skin and skeleton baked at the new lengths, accessories, tone, motions). `tests/character-steady.py` now covers every base.
30. **🛡 Report: each player's session report** (29 November 2026, 22:55; `kit/session-audit.js`): a button in every page's header: the servers this visit reached with the bytes each way and each CCN Cloud call; every write to the device's browser storage; any permission asked for; and the release check (the page's files hashed on the device and compared with the release manifest). Kept in the tab only; can be kept as a file. For players with an account (for now, everyone).
31. **The cape as fabric** (29 November 2026, 23:50; `kit/cloth.js`, `kit/character.js`): in the Humanoid Laboratory and every game with a humanoid, the cape is a sheet of cloth pinned across the shoulders, hanging, swinging with the motion and kept out of the body (capsules round the bones); a still picture lets it settle. The exported figure keeps the plain stiff cape.

32. **Whole outfits on the shells** (30 November 2026, 03:26): the CC0 Peasant and Ranger (Quaternius), worn whole or part by part; the skin under them hidden by the cloth itself (04:02, B26).
33. **Your own VRM, and your character in the games** (30 November 2026, 04:42, build 2026.11.30-0442): the Humanoid Laboratory reads a `.vrm` (VRM 0.x or 1.0, such as a VRoid character) with pixiv's three-vrm (MIT, `kit/three-vrm/`, checked byte for byte), gives it the shells' thirteen CC0 motions, its height and a pose, and shows its licence from the file; **🎮 Use in the games** makes a character on a shell (as its whole .glb) or a VRM the player's own, kept on the device only (`kit/my-character.js`); **Clown Run's Runner** lets the player run, jump and fall as it on the donut (`kit/ragdoll.js` now takes any rig). Only the look changes: the rules, the score and the CCN Cloud's replay are the same.
34. **A VRM's own face** (1 December 2026, build 2026.12.01-0911): it blinks by itself; the Humanoid Laboratory chooses its expression; in Clown Run it winces when struck, looks dazed while dizzy, smiles when the round is won (`makeFace` in `kit/character-vrm.js`).
35. **A VRM's hair and clothes sway in the games** (1 December 2026): its spring bones sized with the figure (stiffness, gravity and radii were in metres, so at a quarter of its size they swung four times too hard) and reckoned in the runner's own space, so being carried round the donut no longer flings them (`scaleVRM`, `swayWith` in `kit/character-vrm.js`).

---
© Computational Classnotes · CC BY-NC-SA 4.0
