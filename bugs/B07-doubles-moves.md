# B07 · Doubles could not be played the way the owner tried

*CCN Casual Games · found 29 November 2026, 00:30 · fixed 29 November 2026, 00:35 · fixed*

1. **Where:** Doubles (`games/doubles/`)
2. **What was seen:** The owner could not move the tiles in the test copy.
3. **How it was found:** The owner, testing.
4. **Cause:** The board listened only to touch events (a swipe with a finger) and the arrow keys: a mouse could not drag, and there were no buttons.
5. **Fix:** Pointer events, which cover a finger and a mouse alike (a drag shorter than 24 pixels ignored), and arrow buttons under the board.
6. **Checked by:** The owner's tests.
7. **Commit:** `bbddfbc`
8. **Lesson:** Every move needs a way for a finger, a mouse and a key.

---
By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
AI System Programming Laboratory

© Computational Classnotes · CC BY-NC-SA 4.0
