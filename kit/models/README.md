# kit/models: 3D characters shared by the games

1. **`xbot.glb`:** X Bot, character and animations (idle, walk, run, and four more) from **Adobe Mixamo**, as distributed with the three.js examples; the same file as `labs/hillwalk/models/Xbot.glb`. Mixamo's terms allow its use, royalty-free, inside a project such as these games, but not its redistribution as a standalone asset. A real human figure, 1.81 m tall in a T-pose, with motion-captured movement.
2. **Used by:** the Humanoid Laboratory (`studio/`) and every character made there, through `kit/character.js` (which reshapes, dresses and poses it from a description, never changing the file); and Clown Run (`games/clownrun/`), which dresses it as a clown in code: the costume painted by a shader from where each point of the skin lies in the rest pose, and the nose, eyes, brows, smile, wig, hat, ruff, buttons, cuffs and shoes fixed to its bones.
3. **Why this figure:** no openly licensed (CC0 or CC BY), rigged, human-looking clown was found on 29 November 2026; every rigged clown found was under a paid licence. The CC0 KayKit characters were tried and set aside at the owner's wish.

---
© Computational Classnotes · CC BY-NC-SA 4.0 (this note); the model under the terms above.
