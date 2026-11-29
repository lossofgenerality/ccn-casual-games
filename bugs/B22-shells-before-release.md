# B22 · Humanoid Laboratory, the shells: six faults caught before the push

*CCN Casual Games · found 29 November 2026, 22:15 · fixed 29 November 2026, 22:31 · fixed, before release*

1. **Where:** the Humanoid Laboratory on the new shells (`kit/character.js`, `studio/studio.js`, the packed `kit/models/shell-*.glb`), and its documents.
2. **What was seen:** 1. on a shell, the ruff, scarf and tie sat on the chin; 2. the exported `.glb`'s dark underwear turned bluish with a light skin tone; 3. on the 2D sheet the shells' T-pose arms ran out of their panels; 4. the height slider showed 1.81 m on every base (the female shell is 1.77 m); 5. the steady test failed on "dance" on the mannequin; 6. "23:10" written in the guide, the README and the release note at 22:31 (as B02).
3. **How it was found:** Hikari's screenshots and tests in headless Chrome, and the build stamp's time, before the push.
4. **Cause:** 1. the shell's neck counted in its chest box, so neckwear drawn for the mannequin's chest was carried too high; 2. the tone baked as the material's colour, which tints everything, where the shader tints only the skin; 3. panels 560 px wide whatever the arms' reach; 4. the slider's words used the mannequin's height; 5. the mannequin has no dance: it plays idle, and the test caught the end of the fade from the sneak; 6. a time written from expectation, not read.
5. **Fix:** 1. the chest box made of the spine bones only, as the mannequin's; 2. the tone baked into a copy of the texture by the shader's own rule, in linear light; 3. each panel as wide as the arms reach; 4. the base's own height (`baseHeight`); 5. the test skips motions a base has not; 6. the time read from the clock (22:31) and corrected.
6. **Checked by:** screenshots of the live and the exported figure side by side; `tests/character-steady.py` (every base, all steady); the sheet re-drawn.
7. **Commit:** the commit of the shells (29 November 2026, 22:3x).
8. **Lesson:** a measured box must hold the same parts on both figures; bake by the same rule the screen uses.

---
By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
AI System Programming Laboratory

© Computational Classnotes · CC BY-NC-SA 4.0
