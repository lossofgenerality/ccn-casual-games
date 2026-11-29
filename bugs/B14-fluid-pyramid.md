# B14 · Fluid Maze: a heap stayed a pyramid

*CCN Casual Games · found 29 November 2026, 04:48 · fixed 29 November 2026, 05:06 · fixed*

1. **Where:** Fluid Maze
2. **What was seen:** The beads formed a pyramid and stayed one (a screenshot).
3. **How it was found:** The owner (R79).
4. **Cause:** A drop on the surface moved only where it could fall at once; nothing levelled a heap.
5. **Fix:** A surface drop slides along the surface toward a lower place within 12 squares; on a level box a heap slumps and widens and comes to rest; drops stick together below a tilt of 70 and break off at 70 or steeper; a Brownian shimmer so still water moves.
6. **Checked by:** The owner: "much much better".
7. **Commit:** `b21d710`

---
By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
AI System Programming Laboratory

© Computational Classnotes · CC BY-NC-SA 4.0
