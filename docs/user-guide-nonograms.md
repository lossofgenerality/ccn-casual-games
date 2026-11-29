# Nonograms: user guide

*CCN Casual Games · CCNG 1.0a1 · updated 28 November 2026, 20:02 (Europe/Dublin)*

> By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
> AI System Programming Laboratory

## 1. The game

1. **A hidden picture** in a grid. The numbers beside each row and above each column are the lengths of that line's runs of filled squares, in order, with at least one empty square between runs. For example, *2 3* means a run of two, a gap, then a run of three.
2. **Every picture is made by the CCN Cloud** and can be solved **line by line**: in each row or column, some squares are certain from its numbers and what is already known; working through the lines again and again reveals the whole picture. So each has exactly one solution, and no guessing is ever needed.
3. **Sizes:** Small 5 × 5, Medium 10 × 10, Large 15 × 15.
4. **The device knows only the numbers,** never the picture. A grid that matches every row and column is the picture, since there is only one.

## 2. Playing

1. **■ Fill:** tap a square to fill it; tap again to clear it.
2. **✕ Cross:** mark squares you know are empty (or right-click on a computer). A crossed square cannot be filled by mistake. Crosses are not moves.
3. **A line's numbers turn grey** when the line matches them.
4. **Thicker lines** every five squares help counting.

![Nonograms on an iPhone](screenshots/iphone-nonogram-play.png){width=32%} ![Solved](screenshots/iphone-nonogram-solved.png){width=32%}

## 3. The score

1. **Time is not counted; moves are.** A move is filling or clearing a square.
2. **Score:** 100 × squares × filled squares ÷ moves, rounded down. A perfect game (each square of the picture filled once, nothing else) scores 100 × squares: 2500, 10 000 or 22 500.
3. **The CCN Cloud** makes the same picture again from its seed, replays every move, and gives the score that counts.

## 4. Offline, and competitions

1. **Pictures come from the CCN Cloud** and are kept on the device for offline play, as for Sudoku (its guide, section 4).
2. **Competitions** as for every CCN game (the Tower of Hanoi guide, section 5).

## 5. On a computer

![Nonograms on a computer](screenshots/desktop-nonogram-solved.png){width=90%}

*The screenshots were made with pictures made by the tested kernel, run on the owner's Mac, and a stand-in for the CCN Cloud's replies.*

## 6. Updating the app

1. **The Update button** is always at the top right of every page. It fetches the newest release of CCN Casual Games at once, without uninstalling: offline it changes nothing and says so; online it replaces the app's files and reloads the page.
2. **What is kept:** your nickname and key, your settings, and your games kept on this device and waiting to be sent.
3. **While a game is running** (its clock ticking) or games are being sent, it asks you to pause or finish first.
4. **Update now:** the app also looks for a new release when it is opened or brought back to the screen, and every half hour; when one is ready the button turns orange and reads *Update now*. It never reloads by itself. The build and the date of the release you have are at the foot of every page.

---
© Computational Classnotes · CC BY-NC-SA 4.0
