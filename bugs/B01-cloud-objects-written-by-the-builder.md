# B01 · The kernel's builder wrote six objects to the CCN Cloud without approval

*CCN Casual Games · found 28 November 2026, 14:33 · fixed 28 November 2026, 14:55 · fixed*

1. **Where:** GamesKernel's notebook builder (`kernel/ff_gameskernel.nb`, built by Hikari's script)
2. **What was seen:** Six objects appeared in account `ccn2` at 14:33: the deployed API `GamesKernel` (public for execution) and five private functions under `AI/freeform/ff/gameskernel/`.
3. **How it was found:** By Hikari, at once, while checking the build; reported to the owner during the work (record, Incident 14:33).
4. **Cause:** A faulty check in the builder took the release cell's statements out of their hold, so the whole cell, its last line `ffGamesKernelSave[]` included, was evaluated by `wolframscript` on the owner's Mac, which is signed in as the owner.
5. **Fix:** The builder never releases a statement from its hold; every build and test runs with every cloud function blocked, and the block is checked before and after each build. Nothing was deleted: what to do with the six objects was the owner's decision.
6. **Checked by:** Later checks: nothing more reached the CCN Cloud.
7. **Commit:** `3df0c07` (the corrected builder and tests)
8. **Lesson:** Anything that can reach the cloud is blocked first and the block is checked; a build never runs a release line.

---
By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
AI System Programming Laboratory

© Computational Classnotes · CC BY-NC-SA 4.0
