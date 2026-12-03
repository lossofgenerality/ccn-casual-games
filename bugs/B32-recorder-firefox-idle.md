# B32 · Recording a game in Firefox: "This browser gave no video in any format"

*CCN Casual Games · found 3 December 2026, 02:17 · fixed 3 December 2026, 02:25 · fixed*

1. **Where:** the CCN Three Recorder in the games (`kit/recorder.js`; the recorder itself, `kit/three-recorder/ccn-three-recorder.js`, from GitHub ccn-scene-recorder), in Firefox.
2. **What was seen:** the owner, in Firefox on Clown Run's page, pressed ● Record; a few seconds later the panel said "This browser gave no video in any format. Try Make film, or another browser." (her screenshot, 02:17: "does not work on firefox").
3. **How it was found:** by the owner. Firefox could not be run in the test machine (Mozilla's site is not reachable from it), so the cause was found by measurement in Chrome: on every game page waiting to start, the game draws nothing (0 draw calls in 2 s on Clown Run, Ring Tower, Sky Flyer, Crumple Crossing, Neon Slope and Life).
4. **Cause:** a canvas gives the recorder a frame only when it is drawn, and Firefox's recorder writes nothing at all until the first frame comes (Chrome writes the sound meanwhile, which is why the tests in Chrome passed). The recorder's self-check, made for formats that do not work (Chrome's MP4 with sound, Firefox's MP4), took 3 s without data for a broken format and tried the other container; Firefox has only WebM, so it gave up. The recorder's own app draws all the time and never showed it.
5. **Fix** (CCN Three Recorder 1.0a7): the recorder asks the canvas for a frame (`requestFrame`) as it starts and when no data has come; if still nothing comes and there is no other container to try (or it has already switched once), it is the canvas, not the format: it **keeps recording**, saying "Recording, but nothing has been drawn yet: the recording begins when the scene moves (start the game, or turn the view)", and asks again every second; when data comes, it says it is recording. Stopped before anything was drawn, it says so ("nothing was drawn while recording"), not that the browser failed.
6. **Checked by:** Chrome made to behave as Firefox does (WebM only, the frame request switched off, sound off, so nothing is written until a frame comes), Clown Run waiting to start: recording 6 s idle (the message as above), then the game started, 4 s more: a WebM with video (VP8, 554 × 739). The recorder's release test passed; all 14 canvas pages recorded video and the game's sound in Chrome. **Still to be seen in Firefox itself by the owner.**
7. **Commit:** this fix's commit (CCNG build 2026.12.03-0226; GitHub ccn-scene-recorder, CCN Three Recorder 1.0a7).

---
By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
AI System Programming Laboratory

© Computational Classnotes · CC BY-NC-SA 4.0
