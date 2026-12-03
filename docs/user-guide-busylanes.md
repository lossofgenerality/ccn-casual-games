# Busy Lanes: user guide

*CCN Casual Games · CCNG 1.0a1 · updated 3 December 2026, 03:40 (Europe/Dublin)*

> By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
> AI System Programming Laboratory

## 1. The game

1. **Hop the CCN tile as far as you can.** Ahead lie rows of three kinds, drawn from the game's seed:
   1.1. **grass,** safe; trees stand in the way (at most three in a row, so there is always a way through);
   1.2. **roads,** with cars and lorries going one way or the other; a car that reaches you ends the game;
   1.3. **rivers,** deep: you must hop onto a log and ride it; the logs carry you along, and carried past the edge of the board you are lost.
2. **The board** is nine columns wide; the traffic comes from beyond it.
3. **It gets harder every 15 rows:** faster cars, more of them, faster logs, and fewer logs on the rivers.
4. **The game ends** when you are hit, fall in, are carried off, or stand without getting further for 10 seconds.
5. **You may hop back,** but not more than three rows behind the furthest you have reached.

## 2. Playing

1. **Hopping:** tap the scene to hop forward, or swipe to hop that way; the arrow keys or W, A, S, D; or the buttons ◀ ▲ ▼ ▶. The first hop begins the game.
2. **Pause** (or P), or leaving the page, pauses; **Go on** carries on. **End game** stops and keeps the game as it stands.
3. **3D** needs WebGL; on a device without it the page says so. On a phone the game fills the screen once you start; **↩ Page** brings the page back.

![Busy Lanes on an iPhone](screenshots/iphone-busylanes-play.png){width=32%} ![On a Pixel](screenshots/pixel-busylanes-play.png){width=32%} ![The game ended](screenshots/pixel-busylanes-over.png){width=32%}

## 3. The score

1. **10 for each row reached** (the furthest, not counting hops back and forth).
2. **The game is recorded hop by hop:** each hop with the tick (a thirtieth of a second) it was made at and its way, and the number of ticks played. Every car and log is placed by a sum from the seed and the tick alone, so the CCN Cloud replays every tick and gives the score that counts.
3. **Offline:** the game plays fully offline; finished games wait on the device until the CCN Cloud can be reached.

## 4. Competitions

As for every CCN game (the Tower of Hanoi guide, section 5). In a round, everyone plays from the same seed: the same rows, the same traffic, the same logs.

## 5. On a computer

![Busy Lanes on a computer](screenshots/desktop-busylanes-play.png){width=90%}

## 6. Recording a game

The red ● over the corner of the scene, or the key R, records the game, with its sound, into a video in your downloads (`docs/api.md`, 9h2). It never uses the microphone.

## 7. Updating the app

1. **The Update button** is always at the top right of every page. It fetches the newest release of CCN Casual Games at once, without uninstalling: offline it changes nothing and says so; online it replaces the app's files and reloads the page.
2. **What is kept:** your nickname and key, your settings, and your games kept on this device and waiting to be sent.
3. **While a game is running** (its clock ticking) or games are being sent, it asks you to pause or finish first.
4. **Update now:** the app also looks for a new release when it is opened or brought back to the screen, and every half hour; when one is ready the button turns orange and reads *Update now*. It never reloads by itself. The build and the date of the release you have are at the foot of every page.

---
© Computational Classnotes · CC BY-NC-SA 4.0
