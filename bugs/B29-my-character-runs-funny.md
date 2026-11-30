# B29 · The player's character ran funny in Clown Run

*CCN Casual Games · found 30 November 2026, 05:20 · fixed 30 November 2026, 05:28 · fixed*

1. **Where:** the player's own character in Clown Run (`kit/my-character.js`, `kit/character-vrm.js`): a VRM, and the characters on the shells.
2. **What was seen:** the owner's recording (48 seconds, deleted at the owner's request once read): her VRoid character and the first characters on the shells ran with a skipping, bounding gait beside what a running clown does; the VRM's hands were open and stiff. At the last life she fell as a ragdoll, as the clown does (as meant: with three lives only the last blast throws the runner).
3. **How it was found:** the owner (05:20), on the live site.
4. **Cause:** two things.\
   4.1. The game played the shells' CC0 **run**, a slow bounding jog: a cycle of 1.17 s with the hips rising and falling 25 cm. The mannequin's run, which the clown uses, has a cycle of 0.70 s. The shells' **sprint** (0.83 s, its planted foot at about 2.8 m/s) matches the runner's speed on the donut (about 2.9 m/s for a figure of 1.77 m).\
   4.2. Only the body's bones were carried to a VRM, not the fingers, so a VRM's hands stayed open while the shells' close into fists. The carried motion was checked against the shell, frame by frame: the arms' and legs' directions agree to about 0.03.
5. **Fix:** a game's `run` is now the shells' sprint (their jog stays as `jog`); the fingers are carried to a VRM, thumb to little finger, three joints each.
6. **Checked by:** a VRM sprinting with closed hands, from the side, through a whole cycle; a VRM and the ranger running in Clown Run with the security policy on. The owner's own character is to be checked by the owner, on the live site.
7. **Commit:** this fix's commit.

---
By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
AI System Programming Laboratory

© Computational Classnotes · CC BY-NC-SA 4.0
