# B28 · A VRM's head ornament buried in black in the game

*CCN Casual Games · found 30 November 2026, 05:15 · fixed 30 November 2026, 05:18 · fixed*

1. **Where:** a VRM as the player's character in Clown Run (`kit/my-character.js`, `kit/character-vrm.js`).
2. **What was seen:** the owner's VRoid character's lightning-bolt hair ornament was drawn right in the Humanoid Laboratory, but in Clown Run it sat in a black band; the character's outlines were heavy too. The owner's two screenshots, laboratory and game.
3. **How it was found:** the owner (05:15), on the live site.
4. **Cause:** a VRM's toon material (MToon) draws an outline around each part, a copy of the part pushed out along its normals and coloured black. In "world" mode, the usual one, the outline's width is in metres and stays the same whatever the figure's scale. In the game the figure is drawn at about a quarter of its size (0.46 units tall), so its outlines were four times as thick for its size. A thin, flat part such as the ornament was buried in its own outline.
5. **Fix:** a VRM's size is now set by `scaleVRM(vrm, holder, k)`, which scales the outline widths with the figure. A game asks `loadMyCharacter({ height })` for the size it wants, and the outlines come in step. The laboratory does the same with the height slider.
6. **Checked by:** Alicia Solid (VRM 0.x, outlined) at the game's size, before and after: the outlines back to their drawn width and the mouth's and collar's dark blobs gone; run, jumped and stood dizzy in Clown Run with the security policy on. Spec tests (303) and the audit pass. The owner's own character is to be checked by the owner, on the live site.
7. **Commit:** this fix's commit.
8. **Not the whole story:** the ornament stayed black after this fix; its own cause, the materials' step left out of a game's update, is B30. The outline fix stands.

---
By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
AI System Programming Laboratory

© Computational Classnotes · CC BY-NC-SA 4.0
