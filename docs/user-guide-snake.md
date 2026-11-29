# Snake: user guide

*CCN Casual Games · CCNG 1.0a1 · updated 28 November 2026, 20:36 (Europe/Dublin)*

> By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
> AI System Programming Laboratory

## 1. The game

1. **A snake on a board**, 15 × 15 or 20 × 20 squares. It starts three squares long in the middle, heading right, and moves one square every tick, eight ticks a second.
2. **Steer it to the food;** each piece eaten makes it one square longer, and new food appears on an empty square.
3. **The game ends** when the snake hits a wall or its own body. The square its tail is just leaving is free, unless it is eating at that moment.

## 2. Playing

1. **Start** begins (or carries on); **Pause**, or the Space key, pauses. Leaving the page also pauses.
2. **Steering:** swipe on the board; or the arrow keys (or W, A, S, D); or the pad under the board. A turn straight back is ignored. Two turns may be queued ahead.

![Snake on an iPhone](screenshots/iphone-snake-play.png){width=32%} ![The game ended](screenshots/pixel-snake-over.png){width=32%}

## 3. The score

1. **10 for each piece of food.**
2. **The game is recorded tick by tick:** each turn with the tick it took effect, and the number of ticks played. The CCN Cloud replays every tick, with the food drawn from the same seed, and gives the score that counts.
3. **Offline:** the game plays fully offline; finished games wait on the device until the CCN Cloud can be reached.

## 4. Competitions

As for every CCN game (the Tower of Hanoi guide, section 5). In a round, everyone plays the same board size from the same seed.

## 5. On a computer

![Snake on a computer](screenshots/desktop-snake-play.png){width=90%}

## 6. Updating the app

1. **The Update button** is always at the top right of every page. It fetches the newest release of CCN Casual Games at once, without uninstalling: offline it changes nothing and says so; online it replaces the app's files and reloads the page.
2. **What is kept:** your nickname and key, your settings, and your games kept on this device and waiting to be sent.
3. **While a game is running** (its clock ticking) or games are being sent, it asks you to pause or finish first.
4. **Update now:** the app also looks for a new release when it is opened or brought back to the screen, and every half hour; when one is ready the button turns orange and reads *Update now*. It never reloads by itself. The build and the date of the release you have are at the foot of every page.

---
© Computational Classnotes · CC BY-NC-SA 4.0
