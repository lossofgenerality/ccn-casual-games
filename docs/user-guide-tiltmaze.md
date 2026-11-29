# Tilt Maze: user guide

*CCN Casual Games · CCNG 1.0a1 · updated 29 November 2026, 01:02 (Europe/Dublin)*

> By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
> AI System Programming Laboratory

## 1. The game

1. **A wooden board holds a maze.** Tilt the board to roll a steel marble from the start (the green ring, top left) to the glowing goal with its flag (bottom right).
2. **Holes** stand in the cells off the way to the goal; the marble that rolls over one falls in and goes back to the start. There is always exactly one way through, and it has no holes.
3. **The marble speeds up while the board is tilted,** slows by itself on a level board, and bounces gently off the walls.
4. **Twenty levels:** the maze grows from 7 × 7 cells at level 1 to 15 × 15 from level 17, and the holes from 1 to 24.

## 2. Playing

1. **Tilting:** drag on the board; the further you drag from where you touched, the steeper the tilt, in that direction. Let go to level the board. On a computer, the arrow keys (or W, A, S, D) tilt it fully while held.
2. **Start** begins (so does the first touch); **Pause**, the Space key, or leaving the page, pauses. **End game** stops and keeps the game as it stands.
3. **3D** needs WebGL; on a device without it the page says so.

![Tilt Maze on an iPhone](screenshots/iphone-tiltmaze-play.png){width=32%} ![On a Pixel](screenshots/pixel-tiltmaze-play.png){width=32%} ![The game ended](screenshots/iphone-tiltmaze-over.png){width=32%}

## 3. The score

1. **Reaching the goal** scores 1000, and up to 3000 more: one point less for every tenth of a second taken, and 200 less for every fall.
2. **The game is recorded tilt by tilt:** each change of tilt with the tick (a thirtieth of a second) it was made at, and the number of ticks played. The maze comes from the game's seed, so the CCN Cloud replays every tick and gives the score that counts.
3. **Offline:** the game plays fully offline; finished games wait on the device until the CCN Cloud can be reached.

## 4. Competitions

As for every CCN game (the Tower of Hanoi guide, section 5). In a round, everyone plays the same level from the same seed: the same maze and the same holes.

## 5. On a computer

![Tilt Maze on a computer](screenshots/desktop-tiltmaze-play.png){width=90%}

## 6. Updating the app

1. **The Update button** is always at the top right of every page. It fetches the newest release of CCN Casual Games at once, without uninstalling: offline it changes nothing and says so; online it replaces the app's files and reloads the page.
2. **What is kept:** your nickname and key, your settings, and your games kept on this device and waiting to be sent.
3. **While a game is running** (its clock ticking) or games are being sent, it asks you to pause or finish first.
4. **Update now:** the app also looks for a new release when it is opened or brought back to the screen, and every half hour; when one is ready the button turns orange and reads *Update now*. It never reloads by itself. The build and the date of the release you have are at the foot of every page.

---
© Computational Classnotes · CC BY-NC-SA 4.0
