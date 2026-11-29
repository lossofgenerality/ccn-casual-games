# Fluid Maze: user guide

*CCN Casual Games · CCNG 1.0a1 · updated 29 November 2026, 05:05 (Europe/Dublin)*

> By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
> AI System Programming Laboratory

## 1. The game

1. **A box holds a maze,** and a pool of water lies in a room in its top-left corner. Tilt the box to pour the water along the corridors into the drain (the dark grate with the orange rim) in the far corner.
2. **The water behaves like water:** it runs downhill, its drops roll over one another, it pools against walls and lies still once level, and it splits where the corridor splits. Water that runs into a dead end stays there until you tilt it back out.
3. **A gentle tilt pours slowly, a steep one fast.** The surface levels out by itself; on a level box (or a very slight tilt) a heap slowly slumps and spreads into a looser puddle, and the water always shimmers a little.
4. **The water is sticky:** under a gentle tilt its drops cling together and move as a blob; tilt steeply and drops break off and run on their own. Gentle tilts keep the water together, steep ones scatter it into corners.
5. **Twenty levels:** the maze grows from 5 × 5 cells at level 1 to 9 × 9 from level 13, the pool grows from about 300 drops to about 570, and the time allowed shrinks from 98 seconds to 60.

## 2. Playing

1. **Tilting:** drag on the box; the further you drag from where you touched, the steeper the tilt, in that direction. Let go to level the box. On a computer, the arrow keys (or W, A, S, D) tilt it gently while held, so the water sticks together; hold Shift as well for a steep tilt that breaks drops off. Two keys together tilt it corner-wise.
2. **Start** begins (so does the first touch); **Pause**, the Space key, or leaving the page, pauses. **Finish** stops and keeps the game as it stands. The game also ends when all the water is drained, or when the time runs out.
3. **Drained** shows how much has gone down the drain; it turns green at nine tenths.
4. **Sound:** none for now; it is being reworked.
5. **3D** needs WebGL; on a device without it the page says so.

![Fluid Maze on an iPhone](screenshots/iphone-fluidmaze-play.png){width=32%} ![On a Pixel](screenshots/pixel-fluidmaze-play.png){width=32%} ![The game ended](screenshots/iphone-fluidmaze-over.png){width=32%}

## 3. The score

1. **Every drop drained scores 10.**
2. **Nine tenths or more drained earns a time bonus:** a point for every tenth of a second left. So once nine tenths is down, it can pay to press Finish at once rather than chase the last drops.
3. **The game is recorded tilt by tilt:** each change of tilt with the tick (a thirtieth of a second) it was made at, and the number of ticks played. The maze and the pool come from the game's seed, and the water's rules are exact whole-number rules, so the game can be replayed drop by drop.
4. **Offline:** the game plays fully offline; finished games wait on the device until the CCN Cloud can be reached.

## 4. Competitions

As for every CCN game (the Tower of Hanoi guide, section 5). In a round, everyone plays the same level from the same seed: the same maze and the same pool. The CCN Cloud's replay of Fluid Maze is in the kernel; rounds can begin once that build is released.

## 5. On a computer

![Fluid Maze on a computer](screenshots/desktop-fluidmaze-play.png){width=90%}

## 6. Updating the app

1. **The Update button** is always at the top right of every page. It fetches the newest release of CCN Casual Games at once, without uninstalling: offline it changes nothing and says so; online it replaces the app's files and reloads the page.
2. **What is kept:** your nickname and key, your settings, and your games kept on this device and waiting to be sent.
3. **While a game is running** (its clock ticking) or games are being sent, it asks you to pause or finish first.
4. **Update now:** the app also looks for a new release when it is opened or brought back to the screen, and every half hour; when one is ready the button turns orange and reads *Update now*. It never reloads by itself. The build and the date of the release you have are at the foot of every page.

---
© Computational Classnotes · CC BY-NC-SA 4.0
