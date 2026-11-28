# GamesKernel: releasing and testing

*CCNG 1.0a1 · updated 28 November 2026, 19:13 (Europe/Dublin)*

## 1. Releasing (the owner)

1. **Sign in to the account `ccn`** in the desktop Wolfram (the kernel deploys into whichever account is signed in; `ccn2` is not meant for it).
2. **Open `ff_gameskernel.nb` fresh** (`ff_gameskernel.nb/2d4649c9-5dce-4111-986a-f96fd288a5b1`), evaluate its one cell, quit.
3. **What it writes,** all in `ccn`: the functions under `AI/freeform/ff/gameskernel/` (private) and the API `GamesKernel` (public for execution). Nothing else until players and organisers use it.
4. **Then** the pass key and the judges (`docs/organisers-guide.md`, section 1), and the check with `ping`.

## 2. Testing (no cloud call at all)

1. **`tests/GamesKernelTests.nb`** reads the release cell from `ff_gameskernel.nb` and `hanoi-records.json` from the same folder, removes the release call, and evaluates the rest with every cloud and deleting function blocked; the store is held in memory.
2. **Run it in a separate `wolframscript`,** never in a shared kernel. On the owner's Mac, from the folder holding the three files:
   `RunProcess[{"wolframscript", "-code", "$testsDir = \"<that folder>\"; …"}]`, as in `noor/ccn-casual-games/work/run-tests.txt`.
3. **It prints only** an association of True or False, and two counts. Last run 28 November 2026, 19:00: all true.

## 3. A caution learnt on 28 November 2026

`wolframscript` on the owner's Mac is signed in to the CCN Cloud as the owner (`ccn2`). A faulty build check once released the cell's statements from their hold, and the cell ran and wrote six objects to `ccn2` (listed in the conversation record). Every build and test now runs with every cloud function blocked, checked before and after.

---
© Computational Classnotes · CC BY-NC-SA 4.0
