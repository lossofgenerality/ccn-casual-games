# Sky Flyer: user guide

*CCN Casual Games · CCNG 1.0a1 · updated 29 November 2026, 01:18 (Europe/Dublin)*

> By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
> AI System Programming Laboratory

## 1. The game

1. **A paper plane flies on by itself** over the sea at sunset, past small islands. Steer it up, down, left and right through **30 golden rings**; the flight ends after the last one.
2. **Each ring flown through scores 100,** and 20 more for each ring before it in the same run without a miss; **through the middle** (within a third of the way to the edge) adds 50. A miss ends the run. The next ring glows brightest.
3. **Every ring can be reached:** each stands at most a set distance from the last, which the plane can always fly, even at level 20.
4. **Twenty levels:** the plane flies faster, the rings are smaller and stand further apart from one another.

## 2. Playing

1. **Steering:** drag on the sky: up to climb, down to dive, sideways to turn; the further you drag, the harder it steers. Let go to fly level. On a computer, the arrow keys (or W, A, S, D) steer fully while held.
2. **Start** begins (so does the first touch); **Pause**, the Space key, or leaving the page, pauses. **End flight** stops and keeps the flight as it stands.
3. **3D** needs WebGL; on a device without it the page says so.

![Sky Flyer on an iPhone](screenshots/iphone-skyflyer-play.png){width=32%} ![On a Pixel](screenshots/pixel-skyflyer-play.png){width=32%} ![The flight ended](screenshots/iphone-skyflyer-over.png){width=32%}

## 3. The score

1. **The points of the rings,** as in section 1: a perfect flight, every ring through the middle, scores 13 200.
2. **The flight is recorded steer by steer:** each change of steering with the tick (a thirtieth of a second) it was made at, and the number of ticks flown. The rings come from the flight's seed, so the CCN Cloud replays every tick and gives the score that counts. The islands, the sun and the plane's banking are only the view.
3. **Offline:** the game plays fully offline; finished flights wait on the device until the CCN Cloud can be reached.

## 4. Competitions

As for every CCN game (the Tower of Hanoi guide, section 5). In a round, everyone flies the same level from the same seed: the same rings. With equal scores, the earlier flight sent ranks first.

## 5. On a computer

![Sky Flyer on a computer](screenshots/desktop-skyflyer-play.png){width=90%}

## 6. Updating the app

1. **The Update button** is always at the top right of every page. It fetches the newest release of CCN Casual Games at once, without uninstalling: offline it changes nothing and says so; online it replaces the app's files and reloads the page.
2. **What is kept:** your nickname and key, your settings, and your games kept on this device and waiting to be sent.
3. **While a game is running** (its clock ticking) or games are being sent, it asks you to pause or finish first.
4. **Update now:** the app also looks for a new release when it is opened or brought back to the screen, and every half hour; when one is ready the button turns orange and reads *Update now*. It never reloads by itself. The build and the date of the release you have are at the foot of every page.

---
© Computational Classnotes · CC BY-NC-SA 4.0
