# B15 · The colours of all games were washed out

*CCN Casual Games · found 29 November 2026, 14:20 · fixed 29 November 2026, 14:34 · fixed; repainting the pale games open*

1. **Where:** every game (`kit/k3d.js`, `kit/ccng.css`)
2. **What was seen:** Pale, washed-out colours; the owner wants bright, bold colours.
3. **How it was found:** The owner (R10).
4. **Cause:** Soft lighting and tone mapping in 3D; pale bases in the 2D games.
5. **Fix:** A strong sun, a dimmer sky light and neutral tone mapping; the shared colours at full strength; every game's picture drawn with saturation 1.6 and contrast 1.1. Games built on pale bases (the cream boards, the pastel Kirakira Hop) still need their own colours repainted.
6. **Checked by:** The owner.
7. **Commit:** `fcacac1`

---
By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
AI System Programming Laboratory

© Computational Classnotes · CC BY-NC-SA 4.0
