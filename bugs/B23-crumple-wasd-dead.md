# B23 · Crumple Crossing: WASD not working

*CCN Casual Games · found 29 November 2026, 22:53 · fixed 29 November 2026, 22:58 · fixed*

1. **Where:** Crumple Crossing's keys (`games/crumple/crumple.js`)
2. **What was seen:** W, A, S and D did nothing at all.
3. **How it was found:** The owner (R11: "wasd not working at all").
4. **Cause:** The page dropped every key pressed while a button, a link or a menu had the focus, so that typing in a form would not drive the car. After a click on ▶ Start or 🎥 Camera, or a choice in the Play or Livery menu, the focus stayed there, and every driving key was dropped. Until 22:47 a click on the picture moved the focus to it and hid the fault; the free camera of 22:47 stops that click's default, so the focus no longer moved.
5. **Fix:** The driving keys are dropped only in a text box. When a button, link or menu has the focus, a driving key, Space or C takes the focus away from it and gives it to the picture (an arrow key no longer changes the menu, and with it the game). A click on the picture gives it the focus again. The keys are read by their letter and by their place on the keyboard (`KeyW`, `KeyA`, `KeyS`, `KeyD`), so ZQSD on a French keyboard drives as WASD.
6. **Checked by:** headless Chrome: Circuit race, focus on ▶ Start, W held 4.8 s: 0 → 49 km/h; Monster race, focus on the Play menu, W held: 0 → 20 km/h, and the menu still on Monster race. 76 recorded runs agree.
7. **Commit:** the fix's commit
8. **Lesson:** A filter for "the player is typing" must name the text boxes, not every control; and a new gesture that cancels a default can uncover a fault that default was hiding.

---
By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
AI System Programming Laboratory

© Computational Classnotes · CC BY-NC-SA 4.0
