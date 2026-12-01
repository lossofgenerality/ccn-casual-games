# B27 · Your own VRM and your character in the games: four faults caught before the push

*CCN Casual Games · found 30 November 2026, 04:25 to 04:40 · fixed 30 November 2026, 04:40 · fixed, before release*

1. **Where:** the Humanoid Laboratory's VRM base (`kit/character-vrm.js`), the player's character (`kit/my-character.js`), Clown Run's Runner (`games/clownrun/`), the player-safety audit.
2. **What was seen, the cause and the fix of each:**\
   2.1. **Clown Run would not start:** "Identifier 'getPlayer' has already been declared". The game already took `getPlayer` (the player's nickname and key) from `kit/player.js`, and the new import of the same name from `kit/my-character.js` clashed. Fix: imported as `getMyCharacter`.\
   2.2. **A VRM's hair flung out like spines on the donut:** a VRM's spring bones (its swaying hair and cloth) are simulated in the world's units; carried round the donut at about a quarter of its size, and turned every frame to stand on the curved glaze, they were thrown outwards. Fix: in a game the spring bones are left at rest (the hair keeps its shape); in the laboratory they still sway. **Later (1 December 2026):** the cause found and mended, so they sway in the games again: their stiffness, gravity and radii are in metres and are now scaled with the figure, and their swing is reckoned in the runner's own space (`scaleVRM`, `swayWith`).\
   2.3. **The audit failed on three-vrm:** it names `vrm.dev` (the VRM licences' address, as text) and was read as the site's own code. Fix: `kit/three-vrm/` is a kept library like three.js: checked byte for byte against the published npm release (`tools/vendored.json`, `tools/verify_three.sh`), not read as our code.\
   2.4. **Would have been B24 again:** a .glb's pictures are unpacked through `blob:` addresses, which Clown Run's security policy did not allow, so a character on a shell would have been drawn white in the game, as the shells were in the laboratory (B24). Fix: `blob:` added to Clown Run's `img-src` and `connect-src`, before the first run.
3. **How they were found:** by Hikari, testing with the pages' security policy on, as players get them (clicks only), and by the audit.
4. **Checked by:** a VRM 1.0 (pixiv's sample) and a VRM 0.x (Alicia Solid) in the laboratory: read, licence shown, thirteen motions, the 2D sheet, kept across a reload; each sent to the games and run, jumped and stood dizzy in Clown Run; the ranger (a shell in the Ranger outfit) likewise; the ragdoll finding every bone and falling for both VRMs and a shell. Spec tests (303), steadiness on every base and motion, the audit (26 pages, 80 scripts) and `tools/verify_three.sh` pass.
5. **Commit:** this release's commit.

---
By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
AI System Programming Laboratory

© Computational Classnotes · CC BY-NC-SA 4.0
