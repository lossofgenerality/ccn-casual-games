# Game of Life: user guide

*CCN Casual Games · CCNG 1.0a1 · updated 28 November 2026, 19:13 (Europe/Dublin)*

> By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
> AI System Programming Laboratory

## 1. The game

1. **A board of squares,** each alive or empty. At every generation, all squares change at once:
   1.1. a live square with **two or three** live neighbours stays alive; otherwise it dies;\
   1.2. an empty square with **exactly three** live neighbours comes to life.
2. **The edges wrap round:** a pattern leaving on the right comes back on the left, and the top joins the bottom.
3. **No score:** the Game of Life, devised by John Conway in 1970, is for watching what simple rules can make: patterns that stay still, blink, travel or grow.

## 2. Playing

1. **Tap a square** to bring it to life, or to clear it.
2. **Place a pattern:** choose one under *Place* (Glider, Blinker, Toad, Light spaceship, R-pentomino, Acorn, Pulsar, Glider gun), then tap where its top-left corner should go.
3. **Run** and **Pause**; **Step** moves one generation; **Speed** sets how fast it runs; **Clear** empties the board; **Random** fills about a quarter of it at random.
4. **Board:** 24 × 24, 40 × 40, 60 × 60 or 100 × 100 squares.
5. **Keys:** Space runs and pauses; S steps.

![The Game of Life on an iPhone](screenshots/iphone-life.png){width=32%} ![On a Pixel](screenshots/pixel-life.png){width=32%}

## 3. Asking the CCN Cloud

1. **Run in the CCN Cloud** sends the board to the CCN Cloud, which computes the chosen number of generations (10 to 1000) with `CellularAutomaton` in the Wolfram Language.
2. **The page then compares** that answer with its own, square for square, and says whether they agree. They always should; a disagreement would be a fault, to be reported.
3. **This needs the network;** everything else plays offline.

## 4. On a computer

![The Game of Life on a computer](screenshots/desktop-life.png){width=90%}

## 5. Updating the app

1. **The Update button** is always at the top right of every page. It fetches the newest release of CCN Casual Games at once, without uninstalling: offline it changes nothing and says so; online it replaces the app's files and reloads the page.
2. **What is kept:** your nickname and key, your settings, and your games kept on this device and waiting to be sent.
3. **While a game is running** (its clock ticking) or games are being sent, it asks you to pause or finish first.
4. **Update now:** the app also looks for a new release when it is opened or brought back to the screen, and every half hour; when one is ready the button turns orange and reads *Update now*. It never reloads by itself. The build and the date of the release you have are at the foot of every page.

---
© Computational Classnotes · CC BY-NC-SA 4.0
