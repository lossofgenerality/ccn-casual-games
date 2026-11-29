# B09 · Tilt Maze: the marble passed through walls at corners

*CCN Casual Games · found 29 November 2026, 01:10 · fixed 29 November 2026, 01:12 · fixed, before release*

1. **Where:** Tilt Maze (`games/tiltmaze/`)
2. **What was seen:** In a test, the marble crossed a wall where two walls meet.
3. **How it was found:** Hikari's tests, before the release.
4. **Cause:** Where a wall ended at a corner, its end (the post) did not stop the marble.
5. **Fix:** The marble is stopped by any wall in a row or column its footprint spans, and by the end of a wall inside its span (the post at a corner); its footprint never crosses a wall (`games/tiltmaze/tiltmaze-rules.js`).
6. **Checked by:** The game's tests and recorded games.
7. **Commit:** `07a138b`
8. **Lesson:** Test the corners.

---
By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
AI System Programming Laboratory

© Computational Classnotes · CC BY-NC-SA 4.0
