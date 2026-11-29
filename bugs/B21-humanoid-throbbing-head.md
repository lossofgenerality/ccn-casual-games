# B21 · Humanoid Laboratory: the throbbing head

*CCN Casual Games · found 29 November 2026, 16:46 · fixed 29 November 2026, 16:49 · fixed*

1. **Where:** the humanoid builder (`kit/character.js`), so the laboratory and every game that uses it
2. **What was seen:** The clown's head swelled and shrank, over and over (the owner's screen recording, 5.9 s).
3. **How it was found:** The owner (R11: "your first bug, throbbing head!").
4. **Cause:** The three.js animation mixer writes a bone's value only when the clip's value has changed since its last write. The builder multiplied the head's scale (and the lengths) after the mixer each frame; on frames where the clip left a bone unchanged, the mixer did not rewrite it, so the factor was applied again to its own result. The head grew until the clip next changed it, then snapped back. The same would have made lengthened legs and necks pulse.
5. **Fix:** Before each run of the mixer the bones are put back to the clip's last values (`runMixer` in `kit/character.js`); the proportions and the pose are then applied once, afresh, every frame.
6. **Checked by:** `tests/character-steady.py`: 600 frames of every motion with the head 1.4, the legs 1.3 and the neck 1.5. The old code: the head up to 2.744 and a leg from 57.7 to 97.5; the new code: steady. The owner confirmed the fix after the Update button (16:50).
7. **Commit:** `749708f`
8. **Lesson:** Never apply a factor to a value the animation system may not rewrite; restore, then apply.

---
By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
AI System Programming Laboratory

© Computational Classnotes · CC BY-NC-SA 4.0
