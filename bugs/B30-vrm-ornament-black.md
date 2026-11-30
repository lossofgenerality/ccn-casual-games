# B30 · A VRM's hair ornament still black in the game

*CCN Casual Games · found 30 November 2026, 05:38 · fixed 30 November 2026, 05:50 · fixed*

1. **Where:** a VRM as the player's character in a game (`kit/my-character.js`).
2. **What was seen:** after B28's fix the outlines were thin again, but the lightning-bolt ornament of the owner's character still sat in a black rectangle in Clown Run, and was drawn right in the Humanoid Laboratory. The owner's screenshot, 05:38.
3. **How it was found:** the owner, on the live site; reproduced with the owner's own VRM file (given for the purpose and deleted after), rendered both ways side by side.
4. **Cause:** the ornament is a picture cut out of a square (a yellow bolt on a see-through ground), drawn with VRM's toon material (MToon). In a game the figure was updated with a short form of `vrm.update` that left out the spring bones on purpose (B27), but also, by mistake, the materials' own step each frame (`material.update`), which MToon needs to apply its settings. Without it the cut-out was not applied, and the see-through ground was drawn in its colour, black. The laboratory used the whole `vrm.update`, so there the ornament was right. B28's outline fix was real but was not this.
5. **Fix:** a game's update now does everything `vrm.update` does except the spring bones: the bones, the eyes, the expressions, the constraints and the materials' step.
6. **Checked by:** the owner's character at the game's size, before and after, the ornament black before and drawn right after (and the black patches at the sleeves gone too); her character carried from the laboratory into Clown Run with the security policy on; her second VRM (Lucian the Street Fighter) at full and game size, the same. The owner's two files were used only for this test and deleted afterwards.
7. **Commit:** this fix's commit.

---
By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
AI System Programming Laboratory

© Computational Classnotes · CC BY-NC-SA 4.0
