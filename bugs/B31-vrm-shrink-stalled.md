# B31 · Making a VRM's lighter copy stalled in the laboratory

*CCN Casual Games · found 1 December 2026, 09:25 · fixed 1 December 2026, 09:32 · fixed, before release*

1. **Where:** the Humanoid Laboratory, **🎮 Use in the games** with a VRM (`kit/character-vrm.js`, `shrinkVRM`).
2. **What was seen:** the lighter copy of the owner's character for the games (its 130 pictures made at most 512 pixels) took 1.6 s on a test page, but in the laboratory it had not finished after two minutes, and the character never reached the games.
3. **How it was found:** by Hikari, testing with the page's security policy on, before the push.
4. **Cause:** the copy was made on the page itself, one picture at a time, each step waiting its turn behind the drawing of the 3D figure, which keeps the page busy. On the test machine's software renderer each frame of a 48 MB character takes long, so the copy crawled. A phone, drawing slowly too, could do the same.
5. **Fix:** the copy is made in a worker, off the page (`kit/vrm-shrink-worker.js`), and the page goes on drawing. In the laboratory, from the press to "In the games now": 8 s.
6. **Checked by:** the owner's character (her file, kept for the test): the copy made in 4.3 s in the laboratory with the security policy on, 117 pictures made smaller, 45.8 MB to 29.9 MB, graphics memory about 970 MB to 140 MB, her face close up the same to the eye; carried into Clown Run and run.
7. **Commit:** `45ee18c`, then the fix of point 8.
8. **A second fault, pushed and fixed at once (09:33):** to tell a phone, the first version also read the device's memory size (`navigator.deviceMemory`). The player-safety audit forbids that as fingerprinting, and it said so, but my chained command did not stop on the failure, so `45ee18c` went out with it. Fixed a minute later (`bac1303`): a phone is told only by its touch screen being the main pointer. The audit passes again; I now stop on its failure before any push.

---
By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
AI System Programming Laboratory

© Computational Classnotes · CC BY-NC-SA 4.0
