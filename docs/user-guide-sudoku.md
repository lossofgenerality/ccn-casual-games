# Sudoku: user guide

*CCN Casual Games · CCNG 1.0a1 · updated 28 November 2026, 20:02 (Europe/Dublin)*

> By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
> AI System Programming Laboratory

## 1. The game

1. **A 9 × 9 grid** of nine 3 × 3 boxes, some squares given. Fill the rest so that **every row, every column and every box** holds the digits 1 to 9, once each.
2. **Every puzzle is made by the CCN Cloud** and can be solved by reasoning alone: at each step, some square has only one possible digit, or some digit has only one possible square in a row, column or box. So each puzzle has exactly one solution, and no guessing is ever needed.
3. **Levels:** Easy, 40 given; Medium, 32; Hard, about 24 (as few as reasoning alone still allows).
4. **The device never holds the solution.** A full grid with no clash is the solution, since there is only one.

## 2. Playing

1. **Choose a square,** then a digit on the keypad; **⌫** erases.
2. **Pencil notes:** tap **✎**, then digits, to note possibilities in the chosen square; tap **✎** again to place digits. Notes are not moves.
3. **Help on the board:** the chosen square's row, column and box are shaded; squares with the same digit are marked; a digit that clashes with another in its row, column or box turns red.
4. **Keys:** arrows move; 1 to 9 place; 0, Backspace or Delete erase; N switches notes.

![Sudoku on an iPhone](screenshots/iphone-sudoku-play.png){width=32%} ![Solved](screenshots/iphone-sudoku-solved.png){width=32%}

## 3. The score

1. **Time is not counted; moves are.** A move is placing or erasing a digit.
2. **Score:** 100 × blanks² ÷ moves, rounded down. A perfect game (one move per blank) scores 100 × blanks: 4100 on Easy, 4900 on Medium. Each correction lowers it.
3. **The CCN Cloud** makes the same puzzle again from its seed, replays every move, and gives the score that counts.

## 4. Offline

1. **Puzzles come from the CCN Cloud.** Whenever it can be reached, the page keeps a few of each level on the device; the line under *New game* says how many.
2. **A device that has never been online** has no puzzle yet, and says so.

![No puzzle kept yet](screenshots/pixel-sudoku-not-connected.png){width=32%}

## 5. Competitions

As for every CCN game (the Tower of Hanoi guide, section 5): players of 18 and over, a nickname only; one puzzle for everyone in a round, secret until it opens; play as often as you like, the best score counts; a game counts only if it reaches the CCN Cloud before the round closes; the highest score wins, a tie going to the earlier submission; judges review the finalists.

## 6. On a computer

![Sudoku on a computer](screenshots/desktop-sudoku-solved.png){width=90%}

*The screenshots were made with puzzles made by the tested kernel, run on the owner's Mac, and a stand-in for the CCN Cloud's replies.*

## 7. Updating the app

1. **The Update button** is always at the top right of every page. It fetches the newest release of CCN Casual Games at once, without uninstalling: offline it changes nothing and says so; online it replaces the app's files and reloads the page.
2. **What is kept:** your nickname and key, your settings, and your games kept on this device and waiting to be sent.
3. **While a game is running** (its clock ticking) or games are being sent, it asks you to pause or finish first.
4. **Update now:** the app also looks for a new release when it is opened or brought back to the screen, and every half hour; when one is ready the button turns orange and reads *Update now*. It never reloads by itself. The build and the date of the release you have are at the foot of every page.

---
© Computational Classnotes · CC BY-NC-SA 4.0
