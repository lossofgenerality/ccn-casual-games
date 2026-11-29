# Doubles: user guide

*CCN Casual Games · CCNG 1.0a1 · updated 28 November 2026, 20:36 (Europe/Dublin)*

> By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
> AI System Programming Laboratory

## 1. The game

1. **A 4 × 4 board of numbered tiles.** Each move slides every tile as far as it goes one way: up, down, left or right.
2. **Two equal tiles that meet merge** into one of twice the value: 2 and 2 make 4, 4 and 4 make 8, and so on. A tile merges at most once in a move.
3. **After each move a new tile appears** on an empty square: a 2, or now and then (one time in ten) a 4.
4. **The game ends** when no move can change the board. You may also **hand it in** at any time.

## 2. Playing

1. **Swipe** on the board, or use the **arrow keys** (or W, A, S, D).
2. **A move that changes nothing** is not made.
3. **New game** starts afresh; **Hand in** ends the game and keeps its score.

![Doubles on a Pixel](screenshots/pixel-doubles-play.png){width=32%} ![No move left](screenshots/pixel-doubles-over.png){width=32%}

## 3. The score

1. **The total of every merge:** each merge adds the value of the new tile. The page also shows the best tile reached.
2. **The CCN Cloud** replays every move, with the new tiles drawn from the same seed, and gives the score that counts. Time is not counted.
3. **Offline:** the game plays fully offline; finished games wait on the device until the CCN Cloud can be reached.

## 4. Competitions

As for every CCN game (the Tower of Hanoi guide, section 5). In a round, everyone plays from the same seed: the same first tiles, and the same new tiles for the same moves.

## 5. On a computer

![Doubles on a computer](screenshots/desktop-doubles-over.png){width=90%}

## 6. Updating the app

1. **The Update button** is always at the top right of every page. It fetches the newest release of CCN Casual Games at once, without uninstalling: offline it changes nothing and says so; online it replaces the app's files and reloads the page.
2. **What is kept:** your nickname and key, your settings, and your games kept on this device and waiting to be sent.
3. **While a game is running** (its clock ticking) or games are being sent, it asks you to pause or finish first.
4. **Update now:** the app also looks for a new release when it is opened or brought back to the screen, and every half hour; when one is ready the button turns orange and reads *Update now*. It never reloads by itself. The build and the date of the release you have are at the foot of every page.

---
© Computational Classnotes · CC BY-NC-SA 4.0
