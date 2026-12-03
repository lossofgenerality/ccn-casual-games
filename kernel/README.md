# GamesKernel: releasing and testing

*CCNG 1.0a1 · updated 29 November 2026, 00:12 (Europe/Dublin). The accounts: `ccn-hoshino-and-colleagues/common/cloud-accounts.md`.*

## 1. Releasing (the owner, `mode = ccn`)

1. **Hikari asks with the line `mode = ccn`** and waits. The owner signs in to the account `ccn` and confirms.
2. **Open `ff_gameskernel.nb` fresh** (`ff_gameskernel.nb/2d4649c9-5dce-4111-986a-f96fd288a5b1`), evaluate its one cell, quit the kernel, and sign back in to `ccn2`.
3. **The account guard:** the release (`ffGamesKernelSave[]`) and the deployment (`gamesKernelDeploy[]`) refuse to save or deploy anything unless the account resolves to `https://www.wolframcloud.com/obj/ccn/`; signed in to any other account, they return `Failure["WrongAccount", …]` naming where it would have gone, and write nothing.
4. **What it writes,** all in `ccn`: the functions under `AI/freeform/ff/gameskernel/` (private) and the API `GamesKernel` (public for execution: strangers may call it, with no login). Its data, under `Games/`, is private.
5. **Then** the pass key and the judges (`docs/organisers-guide.md`, section 1), and the check as a stranger, with `notebook_disconnect`.

## 2. Testing (no cloud call at all)

1. **`tests/GamesKernelTests.nb`** reads the release cell from `ff_gameskernel.nb` and the recorded games from the same folder, removes the release call, and evaluates the rest; the store is held in memory.
2. **Its safety, in three layers:** the cloud functions are loaded first, outside any block (loading them inside a block can put the real function back); then every cloud and deleting function is blocked, with the cloud base set to an unreachable address (`https://cloud.invalid/`); and the block is checked after the release statements and at the end (`blockHeld`). No test reaches a save or a deploy: the account guard is tested by its refusals only.
3. **Run it in a separate `wolframscript`,** never in a shared kernel, as in `noor/ccn-casual-games/work/run-tests.txt`. Hikari reads the account and the cloud objects before and after each run (reading only) and stops if anything changed.
4. **It prints only** an association of True or False, and counts. Last run 29 November 2026, 14:21 (build 2026.11.29-1430, with Clown Run, Fluid Maze and Kirakira Hop added): 73 checks, all true, and every recorded game of all 19 kinds agreeing with the JavaScript (Fluid Maze's 38 games in 16 seconds).

## 2a. Waiting to be placed in the release cell (front end)

1. `kernel/clownrun.wl` (Clown Run's `clownReplay`), as before.
2. **`kernel/busylanes.wl`** (3 December 2026): Busy Lanes' `busyReplay` and its line in the table of games (at the end of the file). It agreed with the JavaScript on all 37 games of `tests/busylanes-records.json` (Wolfram 15.0, pure functions only, no cloud call); `tests/GamesKernelTests.nb` should then read those records too.

## 3. Two cautions learnt on 28 November 2026

1. **14:33:** a faulty build check released the cell's statements from their hold, and the cell wrote six objects to `ccn2`.
2. **22:22:13:** a debug script, run to find why a test failed, was the first in its run to touch a cloud object; Wolfram loaded its cloud functions inside the block, which put the real `CloudDeploy` back, and `ccn2/GamesKernel` was deployed over. It was made private at 00:03:39 on 29 November, on the owner's word. The three layers of section 2.2 come from this.

---
© Computational Classnotes · CC BY-NC-SA 4.0
