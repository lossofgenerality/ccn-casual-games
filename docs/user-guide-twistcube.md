# Twist Cube: user guide

*CCN Casual Games · CCNG 1.0a1 · updated 3 December 2026, 03:30 (Europe/Dublin)*

> By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
> AI System Programming Laboratory

## 1. The game

1. **A cube made of small cubes,** 2 × 2 × 2 or 3 × 3 × 3, each of its six faces in one colour when solved. It starts scrambled: 11 turns for the small cube, 20 for the large one, drawn from the game's seed.
2. **Turn its faces** until every face shows one colour again. A turn moves one outer layer a quarter turn (or a half turn), carrying the colours of its edges to the next face.
3. **The faces are named** as on any such cube: **U**p, **D**own, **R**ight, **L**eft, **F**ront and **B**ack. Their letters float beside the faces turned towards you.
4. **Clockwise** means clockwise as you look straight at that face from outside.

## 2. Playing

1. **Tap a sticker** to turn its face clockwise. To turn it anticlockwise: press **↻ Clockwise** to switch to **↺ Anticlockwise**, or tap with the right mouse button, or hold Shift.
2. **The face buttons** U, D, R, L, F, B turn a face too, coloured as that face's centre (on the 3 × 3 × 3 cube the centres never move). A right click on a button turns it anticlockwise.
3. **Keys:** U, D, R, L, F, B turn a face clockwise; with Shift, anticlockwise. (On this page R turns the right face; the recorder's key R is off here, and its ● button still records.)
4. **Looking round:** drag anywhere off the stickers to turn the view; pinch, or the mouse wheel, to come nearer or go further.
5. **Undo** turns the last face back. It counts as a move, since the score is counted in moves.
6. **New cube** scrambles a new one; **Cube** chooses its size. **End game** stops and keeps the game as it stands.
7. **3D** needs WebGL; on a device without it the page says so. On a phone the game fills the screen once you start; **↩ Page** brings the page back.

![Twist Cube on an iPhone](screenshots/iphone-twistcube-play.png){width=32%} ![On a Pixel](screenshots/pixel-twistcube-play.png){width=32%} ![Solved](screenshots/iphone-twistcube-solved.png){width=32%}

## 3. The score

1. **1000 for solving, and 1000 more less 5 for each move** (never below 0): solving in 40 moves scores 1800; in 200 moves or more, 1000. Not solved: 0.
2. **The game is recorded turn by turn:** the size, the seed (which gives the scramble) and the list of turns, written as the letters above (U, U' for anticlockwise, U2 for a half turn). The CCN Cloud scrambles the same cube from the seed, makes the same turns and gives the score that counts.
3. **Offline:** the game plays fully offline; finished games wait on the device until the CCN Cloud can be reached.

## 4. Competitions

As for every CCN game (the Tower of Hanoi guide, section 5). In a round, everyone gets the same scramble, of the size the round sets.

## 5. On a computer

![Twist Cube on a computer](screenshots/desktop-twistcube-play.png){width=90%}

## 6. Recording a game

The red ● over the corner of the cube records the game, with its sound, into a video in your downloads (`docs/api.md`, 9h2). It never uses the microphone.

## 7. Updating the app

1. **The Update button** is always at the top right of every page. It fetches the newest release of CCN Casual Games at once, without uninstalling: offline it changes nothing and says so; online it replaces the app's files and reloads the page.
2. **What is kept:** your nickname and key, your settings, and your games kept on this device and waiting to be sent.
3. **While a game is under way** or games are being sent, it asks you to finish first.
4. **Update now:** the app also looks for a new release when it is opened or brought back to the screen, and every half hour; when one is ready the button turns orange and reads *Update now*. It never reloads by itself. The build and the date of the release you have are at the foot of every page.

---
© Computational Classnotes · CC BY-NC-SA 4.0
