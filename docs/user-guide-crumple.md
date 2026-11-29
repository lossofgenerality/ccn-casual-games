# Crumple Crossing: user guide

*CCN Casual Games · CCNG 1.0a1 · updated 29 November 2026, 07:30 (Europe/Dublin)*

> By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
> AI System Programming Laboratory

## 1. The game

1. **Drive fast and crash.** Every vehicle is a frame of steel beams that bend, fold and tear. The harder the blow, the deeper the dent; past their limits, bumpers, bonnets, tailgates, doors and wheels come off. A door's latch gives first, and it swings on its hinges before it is torn away.
2. **Five scenes:**\
   2.1. **Level crossing:** a train of six carriages crosses the road; a sports car flat out reaches the crossing as the train's front carriages pass, a truck as its last ones do;\
   2.2. **Concrete wall:** a wall across the road;\
   2.3. **Pile-up:** six cars left anyhow across the road, a wall behind them;\
   2.4. **The pillar:** a concrete pillar, a little off the road's centre, for an offset blow;\
   2.5. **Head-on:** a fire truck coming the other way.
3. **Four vehicles,** each with its own size, weight, engine and strength: the **sports car** (fastest, lightest, softest), the **SUV**, the **fire truck** (14 tonnes, strong) and the **bus** (12 tonnes, slowest). They are open-source models (section 5).
4. **Thirty seconds a run.**

## 2. Playing

1. **Drive:** ▲ or the up arrow (or W) accelerates; ▼ or the down arrow (or S) brakes, and reverses once stopped; ◀ ▶ or the left and right arrows (or A and D) steer. The steering turns gradually and less at speed.
2. **Start** begins (so does the first press); **Pause**, the Space key, or leaving the page, pauses. **End run** stops and keeps the run as it stands.
3. **🎥 Camera,** or the C key: behind the car, alongside it, or from above.
4. **Watch again, slowly:** after a run, the same run is replayed at a quarter of the speed, from the side.
5. **3D** needs WebGL; on a device without it the page says so. On a phone held upright the view is taller.

![Crumple Crossing on an iPhone](screenshots/iphone-crumple-play.png){width=40%} ![On a Pixel](screenshots/pixel-crumple-play.png){width=40%}

## 3. The score

1. **A point for every kilojoule** the metal of every vehicle in the scene takes as it bends, **300 for each part** torn off, **400 for each wheel**.
2. **How the metal is computed** (in brief; `docs/api.md`, section 9d4i, gives the whole): each vehicle is a lattice of 63 point masses and over 900 beams; a beam pushed past its yield keeps its new length, so the dent stays, and the energy it took is counted; the front and rear are soft crumple zones, the cabin a strong safety cell; a squeezed beam folds to a third of its length and no shorter; a stretched one tears. Parts are welded on, and a weld gives way when the force through it is too great.
3. **The run is recorded move by move:** each change of the controls with the tick (a thirtieth of a second) it was made at. The physics uses only exact arithmetic, so the run replays to the same score anywhere.
4. **Offline:** the game plays fully offline; finished runs wait on the device until the CCN Cloud can be reached.

## 4. Competitions

As for every CCN game (the Tower of Hanoi guide, section 5), once the CCN Cloud's replay of Crumple Crossing is in place; until then it is free play.

## 5. The vehicles

1. **The sports car** is *Car Concept* by Eric Chadwick, © 2024 Darmstadt Graphics Group GmbH (CC BY 4.0, from the Khronos glTF Sample Assets), simplified and with its logos removed.
2. **The SUV, the fire truck and the bus** are by Nate Koenig, Open Source Robotics Foundation (CC BY 3.0, from the Gazebo model library).
3. **What was changed,** and the licences, are in `games/crumple/models/README.md`. None of the authors endorses CCN or this game.

## 6. On a computer

![Crumple Crossing on a computer: a sports car into the train](screenshots/desktop-crumple-play.png){width=90%}

![The head-on scene before the start](screenshots/desktop-crumple-start.png){width=90%}

## 7. Updating the app

1. **The Update button** is always at the top right of every page. It fetches the newest release of CCN Casual Games at once, without uninstalling: offline it changes nothing and says so; online it replaces the app's files and reloads the page.
2. **What is kept:** your nickname and key, your settings, and your games kept on this device and waiting to be sent.
3. **While a game is running** (its clock ticking) or games are being sent, it asks you to pause or finish first.
4. **Update now:** the app also looks for a new release when it is opened or brought back to the screen, and every half hour; when one is ready the button turns orange and reads *Update now*. It never reloads by itself. The build and the date of the release you have are at the foot of every page.

---
© Computational Classnotes · CC BY-NC-SA 4.0
