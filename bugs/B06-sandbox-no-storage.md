# B06 · The games did not run where service workers or IndexedDB are forbidden

*CCN Casual Games · found 29 November 2026, 00:25 · fixed 29 November 2026, 00:25 · fixed*

1. **Where:** the kit (`kit/`), every page
2. **What was seen:** In the private test copy on claude.ai (a sandboxed frame) the pages failed.
3. **How it was found:** Publishing a test copy for the owner.
4. **Cause:** The kit assumed a service worker and IndexedDB; a sandboxed frame and some private modes forbid both.
5. **Fix:** The pages play without them: finished games are kept in memory for the visit.
6. **Checked by:** Played in the sandboxed copy.
7. **Commit:** `74d8968`
8. **Lesson:** Storage may be refused; a game must still play.

---
By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
AI System Programming Laboratory

© Computational Classnotes · CC BY-NC-SA 4.0
