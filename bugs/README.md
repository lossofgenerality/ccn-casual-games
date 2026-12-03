# CCN Casual Games · Bugs and their fixes

*CCNG 1.0a1 · updated 29 November 2026, 22:31 (Europe/Dublin)*

> By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
> AI System Programming Laboratory

1. **What this folder is:** every bug met in CCN Casual Games, from the first build (28 November 2026) on, one file each: where it was, what was seen, how it was found, its cause, its fix, how the fix was checked, the commit, and a lesson where there is one. Begun at the owner's request (29 November 2026, 16:51).
2. **Where they come from:** the conversation record (GitHub ccn-hoshino-and-colleagues, `records/ccn-casual-games/`) and this repository's commits. Times are Dublin times.
3. **Adding one:** the next number, `Bnn-short-name.md`, in the same form, a line in the table below, and `all-bugs.pdf` made again.
4. **Status:** "fixed"; "fixed, before release" (caught by our own tests before a push); or what is still open.
5. **Open:** B13 (Fluid Maze's sound, to be reworked) and B15 (the games on pale bases still to be repainted in bold colours).

| Bug | Found | What | Status | Commit |
|---|---|---|---|---|
| [B01](B01-cloud-objects-written-by-the-builder.md) | 28 November 2026, 14:33 | The kernel's builder wrote six objects to the CCN Cloud without approval | fixed | `3df0c07` (the corrected builder and tests) |
| [B02](B02-times-ahead-of-the-clock.md) | 28 November 2026, 14:55 | Times written ahead of the clock | fixed | `3df0c07`, `cb0d87c` |
| [B03](B03-account-check-read-none.md) | 28 November 2026, 22:12 | The account check could not see who was signed in | fixed | in the kernel's guard, `b66116f` |
| [B04](B04-debug-script-deployed.md) | 28 November 2026, 22:22 | A debug script deployed over `ccn2/GamesKernel` | fixed | `b66116f` |
| [B05](B05-kernel-open-to-anyone.md) | 29 November 2026, 00:03 | `ccn2/GamesKernel` open to anyone | fixed | in the CCN Cloud (no commit) |
| [B06](B06-sandbox-no-storage.md) | 29 November 2026, 00:25 | The games did not run where service workers or IndexedDB are forbidden | fixed | `74d8968` |
| [B07](B07-doubles-moves.md) | 29 November 2026, 00:30 | Doubles could not be played the way the owner tried | fixed | `bbddfbc` |
| [B08](B08-no-puzzles-without-cloud.md) | 29 November 2026, 00:30 | Nonograms and Sudoku had nothing to play without the CCN Cloud | fixed | `bbddfbc` |
| [B09](B09-tilt-maze-corners.md) | 29 November 2026, 01:10 | Tilt Maze: the marble passed through walls at corners | fixed, before release | `07a138b` |
| [B10](B10-fluid-to-and-fro.md) | 29 November 2026, 04:07 | Fluid Maze: the water bounced and wobbled | fixed | `84c85e0` |
| [B11](B11-old-build-from-cache.md) | 29 November 2026, 04:14 | A new build did not show on the page | fixed | `f757c09` |
| [B12](B12-fluid-no-ride-up.md) | 29 November 2026, 04:18 | Fluid Maze: beads rolled beside each other instead of over | fixed | `5e8456f` |
| [B13](B13-fluid-sound.md) | 29 November 2026, 04:32 | Fluid Maze: the water's sound was poor | removed; a new sound open | `9789faa` |
| [B14](B14-fluid-pyramid.md) | 29 November 2026, 04:48 | Fluid Maze: a heap stayed a pyramid | fixed | `b21d710` |
| [B15](B15-washed-out-colours.md) | 29 November 2026, 14:20 | The colours of all games were washed out | fixed; repainting the pale games open | `fcacac1` |
| [B16](B16-clown-camera.md) | 29 November 2026, 14:20 | Clown Run: the camera was fixed on the clown's head | fixed | `fcacac1` |
| [B17](B17-clown-face.md) | 29 November 2026, 14:51 | Clown Run: the clown's face | fixed | `c6ac99b` |
| [B18](B18-blue-under-the-eyes.md) | 29 November 2026, 14:55 | Clown Run: blue things coming out of both eyes | fixed | `c6ac99b` |
| [B19](B19-clown-shoulders.md) | 29 November 2026, 15:05 | Clown Run: the clown's shoulders in skin colour | fixed | `56bf80e` |
| [B20](B20-humanoid-before-release.md) | 29 November 2026, 15:15 | Humanoid Laboratory: six faults caught before the first push | fixed, before release | `ba7ca45` |
| [B21](B21-humanoid-throbbing-head.md) | 29 November 2026, 16:46 | Humanoid Laboratory: the throbbing head | fixed | `749708f` |
| [B22](B22-shells-before-release.md) | 29 November 2026, 22:15 | Humanoid Laboratory, the shells: six faults caught before the push | fixed, before release | the shells' commit |
| [B23](B23-crumple-wasd-dead.md) | 29 November 2026, 22:53 | Crumple Crossing: WASD not working | fixed | `f8cfb50` |
| [B24](B24-shells-drawn-white.md) | 29 November 2026, 23:01 | Humanoid Laboratory: the shells drawn white | fixed | this fix's commit |
| [B25](B25-update-notice-stays.md) | 29 November 2026, 23:01 | The update notice stayed on the screen | fixed | this fix's commit |
| [B26](B26-neck-gone-under-top.md) | 30 November 2026, 03:46 | Humanoid Laboratory: the neck disappeared above the top, then joined badly at the collar | fixed | `af4cea9`, then the second fix |
| [B27](B27-vrm-before-release.md) | 30 November 2026, 04:25 | Your own VRM and your character in the games: four faults caught before the push | fixed, before release | this release's commit |
| [B28](B28-vrm-outlines-in-game.md) | 30 November 2026, 05:15 | A VRM's head ornament buried in black in the game | fixed | this fix's commit |
| [B29](B29-my-character-runs-funny.md) | 30 November 2026, 05:20 | The player's character ran funny in Clown Run | fixed | this fix's commit |
| [B30](B30-vrm-ornament-black.md) | 30 November 2026, 05:38 | A VRM's hair ornament still black in the game | fixed | this fix's commit |
| [B31](B31-vrm-shrink-stalled.md) | 1 December 2026, 09:25 | Making a VRM's lighter copy stalled in the laboratory | fixed, before release | this release's commit |
| [B32](B32-recorder-firefox-idle.md) | 3 December 2026, 02:17 | Recording a game in Firefox: "This browser gave no video in any format" | fixed | this fix's commit |

---
By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
AI System Programming Laboratory

© Computational Classnotes · CC BY-NC-SA 4.0
