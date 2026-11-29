# Block Breaker 3D: user guide

*CCN Casual Games · CCNG 1.0a1 · updated 29 November 2026, 01:29 (Europe/Dublin)*

> By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
> AI System Programming Laboratory

## 1. The game

1. **A wall of glowing bricks** stands at the far end of a dark arena; a ball bounces between it and your paddle. Keep the ball in play, and break every brick.
2. **Bricks take one, two or three hits;** the taller and brighter, the stronger. A brick loses a strength with each hit and breaks at none.
3. **Where the ball meets the paddle sets its way back:** the paddle has eight parts, from steep in the middle to wide at the ends, so you can aim.
4. **Three balls.** A ball that passes the paddle is lost; the next rests on the paddle for a second and is then served.
5. **Twenty levels:** the walls grow from 6 to 10 rows and the bricks stronger; the paddle shrinks and the ball speeds up. Every wall is symmetric.

## 2. Playing

1. **The paddle:** touch or drag on the arena where you want it, and it slides there; or hold the ◀ ▶ buttons, or the arrow keys (or A and D).
2. **Start** begins (so does the first touch); **Pause**, the Space key, or leaving the page, pauses. **End game** stops and keeps the game as it stands.
3. **3D** needs WebGL; on a device without it the page says so.

![Block Breaker 3D on an iPhone](screenshots/iphone-blockbreaker-play.png){width=32%} ![On a Pixel](screenshots/pixel-blockbreaker-play.png){width=32%} ![The game ended](screenshots/iphone-blockbreaker-over.png){width=32%}

## 3. The score

1. **10 for each hit,** 40 more for each brick broken; **clearing the wall** adds 1000, 500 for each ball left, and up to 2000 more the sooner (one less for every fifth of a second).
2. **The game is recorded move by move:** each change of the paddle's way with the tick (a thirtieth of a second) it was made at, and the number of ticks played. The wall comes from the game's seed, so the CCN Cloud replays every bounce and gives the score that counts.
3. **Offline:** the game plays fully offline; finished games wait on the device until the CCN Cloud can be reached.

## 4. Competitions

As for every CCN game (the Tower of Hanoi guide, section 5). In a round, everyone plays the same level from the same seed: the same wall.

## 5. On a computer

![Block Breaker 3D on a computer](screenshots/desktop-blockbreaker-play.png){width=90%}

## 6. Updating the app

1. **The Update button** is always at the top right of every page. It fetches the newest release of CCN Casual Games at once, without uninstalling: offline it changes nothing and says so; online it replaces the app's files and reloads the page.
2. **What is kept:** your nickname and key, your settings, and your games kept on this device and waiting to be sent.
3. **While a game is running** (its clock ticking) or games are being sent, it asks you to pause or finish first.
4. **Update now:** the app also looks for a new release when it is opened or brought back to the screen, and every half hour; when one is ready the button turns orange and reads *Update now*. It never reloads by itself. The build and the date of the release you have are at the foot of every page.

---
© Computational Classnotes · CC BY-NC-SA 4.0
