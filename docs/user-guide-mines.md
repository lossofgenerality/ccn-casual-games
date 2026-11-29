# Mines: user guide

*CCN Casual Games · CCNG 1.0a1 · updated 28 November 2026, 19:13 (Europe/Dublin)*

> By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
> AI System Programming Laboratory

## 1. The game

1. **A field of squares,** some hiding mines. Uncover every square **without** a mine.
2. **A number** on an uncovered square tells how many of its eight neighbours hold a mine. A square with no mine around it uncovers its neighbours by itself, spreading over the whole open area.
3. **The game opens with a safe area already uncovered,** the one nearest the middle, so the first click is never a guess.
4. **Boards that need no guessing:** each board the CCN Cloud gives out has been checked to be solvable by reasoning alone, from the numbers, without guessing.
5. **Levels:** Easy, 9 × 9 with 10 mines; Medium, 16 × 16 with 40; Hard, 30 rows × 16 columns with 99.

## 2. Playing

1. **Tap or click** a square to uncover it. Touching a mine ends the game.
2. **Flags** mark squares you are sure hold a mine: tap **⚑ Flag** first (it stays on until tapped again), or **hold** a square, or **right-click** it. A flagged square cannot be uncovered by mistake. Flags are not clicks, and do not count.
3. **Start again:** the same board, from the beginning.
4. **New game:** the next board kept on the device.

![Mines on an iPhone](screenshots/iphone-mines-play.png){width=32%} ![A perfect game](screenshots/iphone-mines-solved.png){width=32%}

## 3. The score

1. **Time is not counted,** since a device's clock cannot be trusted for prizes. **Clicks are.**
2. **The fewest clicks** that clear the board (counting one click for each open area and one for each numbered square touching none, known to players as the board's *3BV*) are shown under *Fewest clicks*.
3. **Score:** 1000 × mines × fewest clicks ÷ your clicks, rounded down. A perfect game on Easy scores 10 000; on Medium 40 000; on Hard 99 000. Touching a mine scores 0.
4. **Every finished game** is kept on the device and sent to the CCN Cloud, which replays it click by click and gives the score that counts.

## 4. Offline

1. **Checked boards are kept on the device:** whenever the CCN Cloud can be reached, the page keeps a few checked boards of each level for later. The line under *New game* says how many.
2. **With none kept and no network,** the page draws a board itself and says so: *Not checked by the CCN Cloud*. Such a board may need a guess.

![Mines without the CCN Cloud](screenshots/pixel-mines-not-connected.png){width=32%}

## 5. Competitions

As for every CCN game (the Tower of Hanoi guide, section 5): players of 18 and over, a nickname only; one board for everyone in a round, secret until it opens and checked to need no guessing; play as often as you like, the best score counts; a game counts only if it reaches the CCN Cloud before the round closes; the highest score wins, a tie going to the earlier submission; judges review the finalists.

## 6. On a computer

![Mines on a computer](screenshots/desktop-mines-play.png){width=90%}

*The screenshots of rounds and of boards marked as checked were made before the kernel's release in the account `ccn`, with boards chosen by the tested kernel run on the owner's Mac and a stand-in for the CCN Cloud's replies.*

## 7. Updating the app

1. **The Update button** is always at the top right of every page. It fetches the newest release of CCN Casual Games at once, without uninstalling: offline it changes nothing and says so; online it replaces the app's files and reloads the page.
2. **What is kept:** your nickname and key, your settings, and your games kept on this device and waiting to be sent.
3. **While a game is running** (its clock ticking) or games are being sent, it asks you to pause or finish first.
4. **Update now:** the app also looks for a new release when it is opened or brought back to the screen, and every half hour; when one is ready the button turns orange and reads *Update now*. It never reloads by itself. The build and the date of the release you have are at the foot of every page.

---
© Computational Classnotes · CC BY-NC-SA 4.0
