# Kirakira Hop: user guide

*CCN Casual Games · CCNG 1.0a1 · updated 29 November 2026, 23:35 (Europe/Dublin)*

> By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
> AI System Programming Laboratory

## 1. The game

1. **Mochi and Onigiri,** the two kawaii cats of CCN Voices, are fleeing across **the Kirakira Isles**, low-poly islands of red and golden rock floating above a sea of sunset clouds, under drifting sparkles and paper lanterns, to **Hidamari Meadow**, the safe land at the end, where the creatures live in peace. Choose which one to play; the other waits for you in the meadow.
2. **They never stop bouncing.** Each time the creature lands it bounces again: in place, or forward to the next row of islands while you ask it to hop.
3. **Missing an island** is a fall into the clouds; **landing next to a Yamikaze**, a shadow kite sweeping across its row, is a catch. Each costs a heart (there are three), and the creature starts again, dizzy, on the main island of the row it left.
4. **The Gloom,** a dark cloud, swallows the rows behind, one by one, after the first five seconds. If it reaches the creature, the game is over: keep moving.
5. **Shizuku crystal flowers** grow on some islands: land on one to gather it.
6. **Twenty levels:** from 23 rows at level 1 to 61 at level 20; the islands grow narrower, the Yamikaze more frequent, and the Gloom faster.

## 2. Playing

1. **On a phone or tablet:** hold a finger on the isles to hop forward; drag it left or right to steer. Lift it to bounce in place and wait (for a Yamikaze to pass, say).
2. **On a computer:** hold the up arrow (or W, or Space) to hop forward; the left and right arrows (or A, D) steer. P or Escape pauses.
3. **Start** begins (so does the first touch or key); **Pause**, or leaving the page, pauses. **End game** stops and keeps the game as it stands.
4. **The creature** is chosen beside the level: Mochi or Onigiri. The choice changes only who you see and hear, not the game.
5. **Sound:** the creatures' own voices, as in CCN Voices: a boing as they hop, a "nya" for a flower, a pop when they fall, a squeak when caught, a purr when safe. The **♪ Sound** button turns them off and on.
6. **Their words** appear in a bubble: ぴょん (boing), わーい! (yay!), わわっ (whoa), きゃー! (eek!), えへへ (hehe), にげろ! (run away!), じーっ (staring).
7. **3D** needs WebGL; on a device without it the page says so.

![Onigiri hopping, on a Pixel](screenshots/pixel-kirakirahop-play.png){width=32%} ![Mochi on an iPhone](screenshots/iphone-kirakirahop-play.png){width=32%} ![Safe in Hidamari Meadow](screenshots/iphone-kirakirahop-over.png){width=32%}

## 3. The score

1. **100 for every new row reached,** and **50 for every crystal flower.**
2. **Reaching Hidamari Meadow** adds 2000, 500 for every heart left, and up to 2000 more: one point less for every tenth of a second taken.
3. **The game is recorded input by input:** each change of steering or hopping with the tick (a thirtieth of a second) it was made at, and the number of ticks played. The isles come from the game's seed, so the game can be replayed hop by hop.
4. **Offline:** the game plays fully offline; finished games wait on the device until the CCN Cloud can be reached.

## 4. Competitions

As for every CCN game (the Tower of Hanoi guide, section 5). In a round, everyone plays the same level from the same seed: the same isles, flowers and Yamikaze. The CCN Cloud's replay of Kirakira Hop is in the kernel; rounds can begin once that build is released.

## 5. The names

| Name | Japanese | Meaning |
|---|---|---|
| **Kirakira** | キラキラ | "sparkle, glitter": the isles and their crystal flowers |
| **Hidamari** | 陽だまり | "a sunny spot": the warm, peaceful meadow at the end |
| **Yamikaze** | 闇風 | "dark wind": the shadow kites |
| **Shizuku** | 雫 | "a drop": the crystal flowers, each with a bright drop at its heart |
| **Puffcap tree, Spiral fern** | | the low-poly plants of the isles, CCN's own |
| **Mochi, Onigiri** | もち, おにぎり | the rice-cake cat and the rice-ball cat, from CCN Voices (`docs/creatures.md` there) |

## 6. On a computer

![Kirakira Hop on a computer](screenshots/desktop-kirakirahop-play.png){width=90%}

## 7. Updating the app

1. **The Update button** is always at the top right of every page. It fetches the newest release of CCN Casual Games at once, without uninstalling: offline it changes nothing and says so; online it replaces the app's files and reloads the page.
2. **What is kept:** your nickname and key, your settings, and your games kept on this device and waiting to be sent.
3. **While a game is running** (its clock ticking) or games are being sent, it asks you to pause or finish first.
4. **Update now:** the app also looks for a new release when it is opened or brought back to the screen, and every half hour; when one is ready the button turns orange and reads *Update now*. It never reloads by itself. The build and the date of the release you have are at the foot of every page.

---
© Computational Classnotes · CC BY-NC-SA 4.0
