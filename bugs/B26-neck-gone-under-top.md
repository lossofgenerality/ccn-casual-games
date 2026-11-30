# B26 · The neck disappeared above the top

*CCN Casual Games · found 30 November 2026, 03:46 · fixed 30 November 2026, 03:48 · fixed*

1. **Where:** the Humanoid Laboratory, the shells dressed in an outfit's top (`kit/character.js`, `dress`).
2. **What was seen:** between the top's collar and the chin, a band of the neck was missing, so the sky showed through and the head looked cut off. The owner's screenshot shows the female shell in the Peasant outfit, second colours.
3. **How it was found:** the owner (03:46), in the browser.
4. **Cause:** the shell's skin under each worn part is hidden inside a box measured from that part and widened by 2.5 cm on every side. On the top, the widening also went upward, past the collar's rim, so 2.5 cm of neck above the collar was hidden too.
5. **Fix:** the top's box now stops 1 cm under the collar's rim instead of 2.5 cm above it. The neck shows from the collar up, and none of the body shows through the clothes. The exported .glb uses the same boxes, so it is fixed there too.
6. **Checked by:** the Peasant and the Ranger on the female and the male shell: the neck whole above every collar, and nothing showing through the tops.
7. **Commit:** this fix's commit.

---
By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
AI System Programming Laboratory

© Computational Classnotes · CC BY-NC-SA 4.0
