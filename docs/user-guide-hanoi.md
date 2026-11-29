# Tower of Hanoi: user guide

*CCN Casual Games · CCNG 1.0a1 · updated 28 November 2026, 19:13 (Europe/Dublin)*

> By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
> AI System Programming Laboratory

## 1. The game

1. **Three pegs and a tower of discs.** Move every disc to the right-hand peg, marked *goal*.
2. **The two rules:** move one disc at a time, the top disc of a peg; and never put a disc on a smaller one.
3. **The score:** 1000 × the number of discs × the fewest possible moves ÷ your moves, rounded down. A perfect game of 4 discs scores 4000; one of 5 discs, 5000. Each extra move lowers it.
4. **Classic or scrambled:** *classic* starts with the whole tower on the left; *scrambled* starts with the discs spread over the pegs, in a legal position. The page always shows the fewest moves possible from the start.

## 2. Opening it

1. **In a browser:** the CCN Casual Games page, then *Tower of Hanoi*.
2. **Installing it as an app:**
   2.1. **iPhone and iPad (Safari):** the Share button, then *Add to Home Screen*;\
   2.2. **Android (Chrome):** *Install* on the home page, or the menu ⋮, then *Install app*;\
   2.3. **computers (Chrome, Edge):** *Install* on the home page, or the install icon in the address bar;\
   2.4. **Linux phones (Firefox):** the menu, then *Install*, where offered, or a bookmark on the home screen.
3. **Offline:** once opened, the games play with no network at all. Finished games are kept on the device and sent when it is next online.

![The home page on an iPhone](screenshots/iphone-home.png){width=32%} ![The home page on a Pixel](screenshots/pixel-home.png){width=32%}

## 3. Playing

1. **Choose** the number of discs (3 to 8) and the start, then *New game*.
2. **Touch:** tap a peg to lift its top disc (it rises), then tap the peg to put it on. Tap the same peg again to put it back. An illegal move is refused, with a word of explanation.
3. **Keys:** 1, 2 and 3 choose the pegs; or ← and → move the highlight and Space or Enter lifts and puts down; Esc puts a lifted disc back.
4. **Start again:** the same puzzle, from the beginning.
5. **Hint from the CCN Cloud:** in free play only, the CCN Cloud names one best next move and how many moves remain at best. Hints need the network.

![Playing on an iPhone](screenshots/iphone-play.png){width=32%} ![Solved, on an iPhone](screenshots/iphone-solved.png){width=32%}

## 4. My games, and the CCN Cloud's score

1. **Every finished game is kept** on the device and sent to the CCN Cloud, which **replays it move by move** under the same rules and gives the score that counts.
2. **The table *My games*** shows, for each game, the score on the device and the CCN Cloud's: *waiting to be sent*, the CCN Cloud's score (in green), or the reason it was refused (in red).
3. **When the CCN Cloud cannot be reached,** the chip at the top says so, and the games wait on the device.

![CCN Cloud not yet connected, on a Pixel](screenshots/pixel-not-connected.png){width=32%}

## 5. Competitions

1. **Who may enter:** players of 18 and over. You choose a nickname; no name or email is needed. Register on the home page, or when you first press *Play* on a round.
2. **A round** is one puzzle for everyone (the same discs and the same scrambled start), open between two times. Its puzzle is secret until it opens.
3. **Play as often as you like;** your best score counts.
4. **Offline:** a round fetched once can be played offline, but **your game counts only if it reaches the CCN Cloud before the round closes.** The page shows the time left.
5. **The ranking:** the highest score wins; **a tie goes to the earlier submission.** Judges review the finalists' games before the results are final.
6. **Prizes:** winners are asked for contact details only when they claim a prize, through a separate form.
7. **Fair play:** play yourself, without help from other people or programs.

![Rounds on an iPhone](screenshots/iphone-rounds.png){width=32%} ![A ranking on an iPhone](screenshots/iphone-ranking.png){width=32%}

*The screenshots of rounds, rankings and the CCN Cloud's scores were made before the kernel's release in the account `ccn`, with a stand-in that answers as the tested kernel does; the example nicknames are invented.*

## 6. Your recovery code

1. **On the home page,** under *Recovery code*: 64 characters in eight groups. Write it down.
2. **On a new device,** paste it under *Bring a player to this device*, then register again with your nickname.
3. **Keep it private:** anyone with it can play as you.

## 7. On a computer

![The game on a computer](screenshots/desktop-play.png){width=90%}

## 8. Updating the app

1. **The Update button** is always at the top right of every page. It fetches the newest release of CCN Casual Games at once, without uninstalling: offline it changes nothing and says so; online it replaces the app's files and reloads the page.
2. **What is kept:** your nickname and key, your settings, and your games kept on this device and waiting to be sent.
3. **While a game is running** (its clock ticking) or games are being sent, it asks you to pause or finish first.
4. **Update now:** the app also looks for a new release when it is opened or brought back to the screen, and every half hour; when one is ready the button turns orange and reads *Update now*. It never reloads by itself. The build and the date of the release you have are at the foot of every page.

---
© Computational Classnotes · CC BY-NC-SA 4.0
