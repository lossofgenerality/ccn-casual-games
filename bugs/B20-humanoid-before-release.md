# B20 · Humanoid Laboratory: six faults caught before the first push

*CCN Casual Games · found 29 November 2026, 15:15 · fixed 29 November 2026, 15:31 · fixed, before release*

1. **Where:** the Humanoid Laboratory (`studio/`, `kit/character.js`)
2. **What was seen:** 1. lengthened legs and arms opened gaps at the knees and ankles; 2. hidden panels (the 2D view, the 2D bar) showed; 3. the eyes sat inside the head; 4. the tie was buried in the chest; 5. on a wide screen the stage, kept in view, covered the About card; 6. on a phone the sprites were tiny.
3. **How it was found:** Hikari's screenshots in headless Chrome, before the first push.
4. **Cause:** 1. the X Bot is built of rigid segments: moving a child bone leaves its parent's segment unstretched; 2. the CSS gave those elements a display that overrode `hidden`; 3. and 4. placed too far back; 5. a sticky card in the same column as the About card; 6. eight frames a row.
5. **Fix:** 1. each segment is stretched in the vertex shader, in the rest pose, by as much as its child bone is moved, so no joint opens; 2. `[hidden] { display: none !important }`; 3. and 4. moved forward; 5. the About card in the other column; 6. four frames a row.
6. **Checked by:** Screenshots at extreme proportions, in the T-pose and running.
7. **Commit:** `ba7ca45`
8. **Lesson:** Look at the extremes before a push.

---
By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
AI System Programming Laboratory

© Computational Classnotes · CC BY-NC-SA 4.0
