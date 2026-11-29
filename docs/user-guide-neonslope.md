# Neon Slope: user guide

*CCN Casual Games · CCNG 1.0a1 · updated 29 November 2026, 00:51 (Europe/Dublin)*

> By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
> AI System Programming Laboratory

## 1. The game

1. **A glowing ball races down an endless track** floating among the stars. Rows of blocks stand across it; touching a block ends the run.
2. **There is always a way through:** every row leaves an opening at least twice the ball's width, and each opening can be reached from the last, even at full speed. Rows that are only partly blocked let you wander; a full wall later may then be far away, so it pays to stay near the openings.
3. **The ball speeds up,** from 1× to 3× over the first three minutes and twenty seconds; steering grows quicker with it.
4. **The track twists and sways** as it goes; that is only the view, and changes nothing in play.

## 2. Playing

1. **Steering:** hold the left or right half of the track, or the ◀ ▶ buttons, or the arrow keys (or A and D). Let go to run straight.
2. **Start** begins (so does the first touch); **Pause**, the Space key, or leaving the page, pauses. **End run** stops and keeps the run as it stands.
3. **3D** needs WebGL; on a device without it the page says so.

![Neon Slope on an iPhone](screenshots/iphone-neonslope-play.png){width=32%} ![On a Pixel](screenshots/pixel-neonslope-play.png){width=32%} ![The run ended](screenshots/iphone-neonslope-over.png){width=32%}

## 3. The score

1. **The distance:** one point for every hundred units travelled (a row is 40 points).
2. **The run is recorded steer by steer:** each change of steering with the tick (a thirtieth of a second) it was made at, and the number of ticks played. The rows come from the run's seed, so the CCN Cloud replays every tick and gives the score that counts.
3. **Offline:** the game plays fully offline; finished runs wait on the device until the CCN Cloud can be reached.

## 4. Competitions

As for every CCN game (the Tower of Hanoi guide, section 5). In a round, everyone runs the same track, from the same seed.

## 5. On a computer

![Neon Slope on a computer](screenshots/desktop-neonslope-play.png){width=90%}

---
© Computational Classnotes · CC BY-NC-SA 4.0
