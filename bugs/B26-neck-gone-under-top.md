# B26 · The neck disappeared above the top

*CCN Casual Games · found 30 November 2026, 03:46 · fixed 30 November 2026, 04:01 (first attempt 03:48) · fixed*

1. **Where:** the Humanoid Laboratory, the shells dressed in an outfit's top (`kit/character.js`, `dress`).
2. **What was seen:** between the top's collar and the chin, a band of the neck was missing, so the sky showed through and the head looked cut off. The owner's screenshot shows the female shell in the Peasant outfit, second colours.
3. **How it was found:** the owner (03:46), in the browser.
4. **Cause:** the shell's skin under each worn part is hidden inside a box measured from that part and widened by 2.5 cm on every side. On the top, the widening also went upward, past the collar's rim, so 2.5 cm of neck above the collar was hidden too.
5. **First fix (03:49, `af4cea9`):** the top's box stopped 1 cm under the collar's rim. The band came back, but the owner's second screenshot (03:51) still showed the neck badly joined at the collar: a box is square, and a collar is not level (lower in front, higher behind), so no single height fits.
6. **Second fix:** no boxes. Each vertex of the skin is tested once, when the clothes change: a short line along its normal, from 6 cm inside the skin to 7 cm out, is checked against the cloth's triangles (top, sleeves, trousers, shoes; not the hood or the pauldron). If it meets cloth, that vertex is under the cloth and hidden; if not, it is drawn. Small holes (an armpit, a crease) are closed. The hidden edge now follows each garment's own rim, collar, cuffs and hems alike. The line starts 6 cm inside because the shells are fuller than the cloth in places (the male's back and sides), where shorter lines let skin show through. The exported .glb leaves out the same triangles.
7. **Checked by:** the Peasant and the Ranger on both shells, from the side, the front, the back and three quarters behind, standing and running, and a mixed outfit (Peasant top, Ranger trousers, bare feet): the neck whole above every collar, no skin through the cloth. A sculpted Ranger exported and loaded back, walking. With the page's security policy on, dressed from the page's own menu. Spec tests (301), steadiness on every base and motion, and the player-safety audit pass.
8. **Commits:** `af4cea9`, then this fix's commit.

---
By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
AI System Programming Laboratory

© Computational Classnotes · CC BY-NC-SA 4.0
