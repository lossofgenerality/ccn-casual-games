# Spiral Drop: user guide

*CCN Casual Games · CCNG 1.0a1 · updated 28 November 2026, 22:00 (Europe/Dublin)*

> By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
> AI System Programming Laboratory

## 1. The game

1. **A ball bounces on a tall tower of round platforms,** one under another, each with a gap. Turn the tower so that the ball falls through the gaps, all the way to the dark base.
2. **Landing on a red part ends the game;** landing on the rest of a platform, the ball bounces and you can turn the tower again before it comes down.
3. **A run:** each platform fallen through in a row scores more than the last (10, 20, 30…). After three in a row the ball smashes the next platform as it lands, red parts and all.
4. **Twenty levels:** level 1 has 9 platforms and each level one more, up to 28; the gaps narrow from four parts (60 degrees) to two (30 degrees), and the red parts grow from none to up to eight of the 24 on each platform.

## 2. Playing

1. **Turning:** drag sideways on the tower (across its whole width turns it half round); or hold the arrow keys (or A and D); or hold the ◀ and ▶ buttons. The tower can turn at most 18 degrees in a tick, about 540 degrees a second.
2. **Start** begins (so does the first turn); **Pause**, the Space key, or leaving the page, pauses. **End game** stops and keeps the game as it stands.
3. **3D** needs WebGL; on a device without it the page says so.

![Spiral Drop on an iPhone](screenshots/iphone-spiraldrop-play.png){width=32%} ![On a Pixel](screenshots/pixel-spiraldrop-play.png){width=32%} ![The game ended](screenshots/iphone-spiraldrop-over.png){width=32%}

## 3. The score

1. **Each platform fallen through** scores 10 times the run so far; **a smash** scores 50; **reaching the base** scores 500, and up to 500 more the sooner it was reached (one less for every fifth of a second).
2. **The game is recorded turn by turn:** each turn of the tower with the tick (a thirtieth of a second) it was made at, and the number of ticks played. The platforms come from the game's seed, so the CCN Cloud replays every tick and gives the score that counts.
3. **Offline:** the game plays fully offline; finished games wait on the device until the CCN Cloud can be reached.

## 4. Competitions

As for every CCN game (the Tower of Hanoi guide, section 5). In a round, everyone plays the same level from the same seed: the same platforms, gaps and red parts.

## 5. On a computer

![Spiral Drop on a computer](screenshots/desktop-spiraldrop-play.png){width=90%}

## 6. Updating the app

1. **The Update button** is always at the top right of every page. It fetches the newest release of CCN Casual Games at once, without uninstalling: offline it changes nothing and says so; online it replaces the app's files and reloads the page.
2. **What is kept:** your nickname and key, your settings, and your games kept on this device and waiting to be sent.
3. **While a game is running** (its clock ticking) or games are being sent, it asks you to pause or finish first.
4. **Update now:** the app also looks for a new release when it is opened or brought back to the screen, and every half hour; when one is ready the button turns orange and reads *Update now*. It never reloads by itself. The build and the date of the release you have are at the foot of every page.

---
© Computational Classnotes · CC BY-NC-SA 4.0
