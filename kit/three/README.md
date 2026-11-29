# three.js, pinned

*CCN Casual Games · updated 28 November 2026*

1. **Release:** three.js r186, npm `three@0.186.1` (the release named in the Three.js plan, at its latest patch). r187 exists; moving to it is the owner's decision.
2. **File:** `three.module.min.js`, made from the package's `build/three.module.js` and `build/three.core.js`, bundled and minified with esbuild into one ES module, so that the pages load nothing from other sites.
3. **Licence:** MIT, `LICENSE` beside this file; copyright the three.js authors.
4. **`GLTFLoader.min.js`:** the package's `examples/jsm/loaders/GLTFLoader.js` (with the `BufferGeometryUtils` and `SkeletonUtils` it uses), bundled and minified with esbuild into one ES module that imports `three.module.min.js`; for Crumple Crossing's car models. MIT, as above.
5. **Renderer used:** `WebGLRenderer`, which every phone of the last years runs.

---
© Computational Classnotes · CC BY-NC-SA 4.0 (this note); three.js itself under its MIT licence.
