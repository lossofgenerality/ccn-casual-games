# Ring Tower: user guide

*CCN Casual Games · CCNG 1.0a1 · updated 28 November 2026, 21:23 (Europe/Dublin)*

> By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
> AI System Programming Laboratory

## 1. The game

1. **A tall tower of coloured rings,** and a cannon in front of it. Each shot that reaches the tower takes one hit off the top ring. Most rings fall at one hit; the darker ones need two, and turn to their light colour after the first.
2. **A guard turns round the top of the tower:** one dark arc at the first levels, up to four at the last. A shot that arrives while the guard is in front of the cannon ends the game. Fire through the gaps.
3. **The guard speeds up with the levels,** and from level 3 it reverses now and then, after 2 to 6 seconds.
4. **Twenty levels:** level 1 has 25 rings, and each level 5 more, up to 120 at level 20. A shot takes a fifth of a second to fly, so fire a little before a gap reaches the cannon.

## 2. Playing

1. **Firing:** touch and hold the tower, or the **Fire** button, or hold the Space key. Holding fires as fast as the cannon allows (about seven shots a second); a quick tap fires one shot.
2. **Start** begins (the first shot also begins); **Pause**, or leaving the page, pauses; **Go on** carries on. **End game** stops and keeps the game as it stands.
3. **Level:** chosen under the tower; changing it begins a new tower.
4. **3D** needs WebGL, which phones and computers of the last years have; on a device without it the page says so.

![Ring Tower on an iPhone](screenshots/iphone-ringtower-play.png){width=32%} ![On a Pixel](screenshots/pixel-ringtower-play.png){width=32%} ![The game ended](screenshots/iphone-ringtower-over.png){width=32%}

## 3. The score

1. **10 for each ring that falls.**
2. **Clearing the tower** adds 1000, and up to 1000 more the sooner it falls: 1000 less one for every tenth of a second taken.
3. **The game is recorded shot by shot:** each shot with the tick (a thirtieth of a second) it was fired at, and the number of ticks played. The tower and the guard come from the game's seed, so the CCN Cloud replays every tick and every shot and gives the score that counts.
4. **Offline:** the game plays fully offline; finished games wait on the device until the CCN Cloud can be reached.

## 4. Competitions

As for every CCN game (the Tower of Hanoi guide, section 5). In a round, everyone plays the same level from the same seed: the same tower and the same guard.

## 5. On a computer

![Ring Tower on a computer](screenshots/desktop-ringtower-play.png){width=90%}

## 6. Updating the app

1. **The Update button** is always at the top right of every page. It fetches the newest release of CCN Casual Games at once, without uninstalling: offline it changes nothing and says so; online it replaces the app's files and reloads the page.
2. **What is kept:** your nickname and key, your settings, and your games kept on this device and waiting to be sent.
3. **While a game is running** (its clock ticking) or games are being sent, it asks you to pause or finish first.
4. **Update now:** the app also looks for a new release when it is opened or brought back to the screen, and every half hour; when one is ready the button turns orange and reads *Update now*. It never reloads by itself. The build and the date of the release you have are at the foot of every page.

---
© Computational Classnotes · CC BY-NC-SA 4.0
