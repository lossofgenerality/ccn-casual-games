# B04 · A debug script deployed over `ccn2/GamesKernel`

*CCN Casual Games · found 28 November 2026, 22:22 · fixed 29 November 2026, 00:13 · fixed*

1. **Where:** a debug script of Hikari's, testing the account guard
2. **What was seen:** `ccn2/GamesKernel` deployed over at 22:22:13.
3. **How it was found:** By Hikari, at once; reported to the owner at once.
4. **Cause:** The cloud functions had first been loaded inside the block, so the block did not hold them and a real `CloudDeploy` was reached.
5. **Fix:** The tests load the cloud functions first, then block them with an unreachable cloud base, check the block, and never reach a save or a deploy; the debug script overwritten with a withdrawal note; the account guard built into GamesKernel (release and deployment only in `ccn`). Nothing deleted.
6. **Checked by:** 64 results, all true, at 00:09; the cloud the same before and after.
7. **Commit:** `b66116f`
8. **Lesson:** A block is only a block if what it blocks is loaded before it.

---
By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
AI System Programming Laboratory

© Computational Classnotes · CC BY-NC-SA 4.0
