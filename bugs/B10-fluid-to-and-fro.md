# B10 · Fluid Maze: the water bounced and wobbled

*CCN Casual Games · found 29 November 2026, 04:07 · fixed 29 November 2026, 04:12 · fixed*

1. **Where:** Fluid Maze (`games/fluidmaze/`)
2. **What was seen:** Beads bounced off each other; a level pool moved to and fro.
3. **How it was found:** The owner (R71).
4. **Cause:** A drop stepped sideways even where it could not then fall; beads were drawn jumping to their squares.
5. **Fix:** A drop steps sideways only where it can then fall, so a level pool lies still; each bead eases smoothly toward its square.
6. **Checked by:** The game's tests; the owner.
7. **Commit:** `84c85e0`

---
By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
AI System Programming Laboratory

© Computational Classnotes · CC BY-NC-SA 4.0
