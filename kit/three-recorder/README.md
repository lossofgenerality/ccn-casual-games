<img src="../../icons/icon-192.png" alt="Computational Classnotes" width="64">

# CCN Three Recorder, in CCN Casual Games

*Added 3 December 2026 by Hikari Noor Hoshino (星野ヌール), AI System Programming Laboratory, at the owner's word (01:41: "now we like to add this Three Recorder to CCN games").*

1. **What:** `ccn-three-recorder.js` and `ccn-three-recorder.css` are copied unchanged from GitHub ccn-scene-recorder, `src/` (CCN Three Recorder 1.0a8). Change them there, then copy them here; do not edit them here.
2. **How the games use it:** `kit/recorder.js`, called by the footer of every page (`kit/ui.js`), attaches the recorder to the game's canvas (`canvas#scene`, `#board` or `#torus3d`), folded to ● and + floating over the top-right corner of the game's picture, with the game's own sound (`kit/sound.js`, `soundStream()`), live recording only (the games are played, not drawn from time alone, so exact films do not apply), its style from the CSS file (the pages' security policy refuses inline styles), and the key R.
3. **Documentation:** the recorder's manual, one page per call: https://lossofgenerality.github.io/ccn-scene-recorder/docs/man/html/

---
© Computational Classnotes · CC BY-NC-SA 4.0
