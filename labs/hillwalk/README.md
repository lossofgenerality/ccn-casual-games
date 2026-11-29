# Hill Walk: a test of 3D characters on terrain

*CCN Casual Games · labs · updated 29 November 2026, 06:30 UTC*

1. **What it is.** A test animation, not a game in the release: an animated 3D humanoid walks, runs and jumps over a procedurally generated hillside in three.js. It tries out what the later character games will need: skinned characters loaded from glTF, blended animations, a third-person camera, and feet that follow the ground.
2. **Where.** `labs/hillwalk/index.html`; on the site, https://lossofgenerality.github.io/ccn-casual-games/labs/hillwalk/ . It is not yet in the service worker, so it does not play offline.
3. **Controls:**\
   3.1. **W, A, S, D** (or the arrow keys) move relative to the camera; the character runs;\
   3.2. **Space** jumps; **Shift** held walks;\
   3.3. drag with the mouse to look round; the wheel zooms;\
   3.4. **1, 2, 3** change the character;\
   3.5. on phones: a stick on the left, **Jump** and **Walk** on the right.
4. **The characters and their licences:**\
   4.1. **Robot**: "RobotExpressive" by Tomás Laulhé (Quaternius), **CC0 1.0**, with morph targets by Don McCurdy; fourteen animations, of which Idle, Walking, Running, Jump and Wave are used;\
   4.2. **Soldier** and **X Bot**: characters and animations from **Adobe Mixamo**, as distributed with the three.js examples. Mixamo's terms allow their use, royalty-free, inside a project such as this page, but not their redistribution as standalone assets; neither has a jump clip, so a slowed running stride is shown in the air;\
   4.3. the files are copied unchanged from three.js r186 (`examples/models/gltf/`) into `models/`.
5. **The terrain:** 240 by 240 metres, 200 cells a side, from seeded value noise (rolling hills, ridges, mountains at the rim, a gentle meadow at the start), coloured by height and slope (sand, two greens, rock, snow), with water, 300 pines, 220 rocks and 5000 tufts of grass. The ground under the feet is read from the same two triangles per cell as the drawn mesh, so the feet meet the hill exactly. Trees and larger rocks block the way.
6. **Code:** three.js r186 from `kit/three/three.module.min.js`; `GLTFLoader` and the two helpers it imports in `kit/three/addons/`, copied unchanged from r186 (MIT).
7. **Tested** in headless Chrome (software WebGL) on 29 November 2026: each character loads; W runs, Space jumps (0.9 m above the ground after 0.25 s, landed after 1.2 s), A and S turn and move as expected; all three characters face the way they move; the phone layout; no errors in the console. Screenshots: `docs/screenshots/labs-hillwalk-*.png`.

---
By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
AI System Programming Laboratory

© Computational Classnotes · CC BY-NC-SA 4.0 (this page and its code); three.js under MIT; the characters under the licences above.
