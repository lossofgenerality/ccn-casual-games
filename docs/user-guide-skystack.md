# Sky Stack: user guide

*CCN Casual Games · CCNG 1.0a1 · updated 28 November 2026, 21:35 (Europe/Dublin)*

> By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
> AI System Programming Laboratory

## 1. The game

1. **Build a stack as high as you can.** A slab slides in over the top of the stack, back and forth; drop it to land it on top.
2. **What overhangs is cut off** and falls; the rest stays, and the next slab is only as large as what was kept. The slabs slide in by turns from the two sides of the stack, along one way and then the other.
3. **A perfect drop:** landed exactly on top (within a hair, 1.5 % of the first slab's side), nothing is cut.
4. **The game ends** when a slab is dropped wholly beside the stack.
5. **The slabs slide faster** as the stack grows, up to twice the first speed at 80 slabs.

## 2. Playing

1. **Dropping:** touch the stack, or the **Drop** button, or press Space. The first touch begins the game.
2. **Pause**, or leaving the page, pauses; **Go on** carries on. **End game** stops and keeps the game as it stands.
3. **3D** needs WebGL; on a device without it the page says so.

![Sky Stack on an iPhone](screenshots/iphone-skystack-play.png){width=32%} ![On a Pixel](screenshots/pixel-skystack-play.png){width=32%} ![The game ended](screenshots/iphone-skystack-over.png){width=32%}

## 3. The score

1. **10 for each slab kept, and 5 more for each perfect drop.**
2. **The game is recorded drop by drop:** each drop with the tick (a thirtieth of a second) it was made at, and the number of ticks played. The side each slab comes from and a little of its speed come from the game's seed, so the CCN Cloud replays every tick and gives the score that counts.
3. **Offline:** the game plays fully offline; finished games wait on the device until the CCN Cloud can be reached.

## 4. Competitions

As for every CCN game (the Tower of Hanoi guide, section 5). In a round, everyone plays from the same seed: the same slabs, from the same sides, at the same speeds.

## 5. On a computer

![Sky Stack on a computer](screenshots/desktop-skystack-play.png){width=90%}

## 6. Updating the app

1. **The Update button** is always at the top right of every page. It fetches the newest release of CCN Casual Games at once, without uninstalling: offline it changes nothing and says so; online it replaces the app's files and reloads the page.
2. **What is kept:** your nickname and key, your settings, and your games kept on this device and waiting to be sent.
3. **While a game is running** (its clock ticking) or games are being sent, it asks you to pause or finish first.
4. **Update now:** the app also looks for a new release when it is opened or brought back to the screen, and every half hour; when one is ready the button turns orange and reads *Update now*. It never reloads by itself. The build and the date of the release you have are at the foot of every page.

---
© Computational Classnotes · CC BY-NC-SA 4.0
