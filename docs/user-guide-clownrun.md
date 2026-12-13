# Clown Run: user guide

*CCN Casual Games · CCNG 1.0a1 · updated 30 November 2026, 04:40 (Europe/Dublin)*

> By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
> AI System Programming Laboratory

## 1. The game

1. **A clown runs on the glazed top of a great donut,** strawberry-pink and strewn with hundreds of sprinkles. He is a real human figure who moves like one (motion-captured running and standing), dressed as a circus clown: white greasepaint painted on his face with a wide red smile, round pink cheeks and arched blue brows, big eyes, a red bulb nose, orange curls round the back of his head and over his ears, a little black hat, a red-and-white ruff, a harlequin suit with dots (blue and yellow on one side, red and white on the other), white gloves and long red shoes.
2. **Some of the sprinkles are alive,** like giant bacteria: glossy rods with no face. Each wakes somewhere round the ring ahead of the clown or behind him, wriggles up out of the glaze for a moment (harmless while it does), and then comes for him:
   2.1. **crawlers**, long rods in bold colours lashing four tails behind them, creep steadily after him, faster as the round goes on;\
   2.2. **hoppers**, shorter and fatter, yellow with black bands, rest, quiver, and then leap at the spot where he stood when they jumped.\
   A red ring on the glaze marks each live one.
3. **A sprinkle that touches the clown sticks to him,** and its fuse burns for a second and a third; then it explodes. The clown loses one of his **three lives**, and the blast pops every sprinkle round him. For two and a half seconds afterwards he is dizzy, and nothing can stick to him.
4. **Two live sprinkles that run into each other both pop.** Leading them together is the clown's one weapon.
4a. **He can jump.** For about half a second he is in the air and nothing can stick to him: jump over a crawler, or out of a hopper's way. After landing he must wait a second and a half before jumping again; the Jump button fills up with orange as the wait runs out. Sprinkles that meet beneath him still pop each other.
5. **The round lasts three minutes.** Survive it for the bonus; lose all three lives and the run ends.
6. **Twenty levels:** more sprinkles awake at once, waking sooner, crawling faster, more of them hoppers, and hoppers resting less between leaps.

## 2. Playing

1. **Running:** drag on the donut in the way to run (a ring shows where the drag began); the clown runs in one of eight directions and stands when you let go. On a computer, hold the arrow keys (or W, A, S, D), two at once for the diagonals.
1a. **Jumping:** the round orange **Jump** button at the bottom right of the game, or Space or J; with the hand on the mouse, a quick right click (also while the left button is held to run) or the mouse's side button; on a phone, a quick tap of a second finger while the first runs. **P** pauses and goes on.
1b. **When he dies** the last blast throws him up off the glaze as a ragdoll, limbs everywhere, and he lands in a heap. (Add `?ragdoll=every` to the page's address to see it at every life lost: he lies there while dizzy, then gets up and runs on.)
1c. **Run as your own character** (30 November 2026): make a character in the [Humanoid Laboratory](../studio/) (on a shell, with its outfit and accessories, or your own VRM, such as a VRoid character) and press **🎮 Use in the games** there; then choose it under **Runner**, beside Centre view. It runs, jumps, stands dizzy and falls as a ragdoll as the clown does. A VRM also shows it on its face (1 December 2026): it blinks, winces when struck, looks dazed while dizzy, smiles when the round is won and looks sad when it is lost; and its hair and clothes sway as it runs (1 December 2026). It is kept on this device only; **The clown** brings him back. Only the look changes: the rules, the score and the CCN Cloud's replay are the same.
1d. **Donut Forest** (13 December 2026): choose it under **Scene**, beside Runner, and the donut stands in a forest of round trees, blossom trees, bushes and ferns, growing round its waist, outside and in the hole, below the edge of the glaze, so that none stands in the runner's way; their leaves are painted in three flat tones, as in hand-drawn animation. The forest is CCN's own, grown in Blender by Free Form Accretions; it is fetched the first time the scene is chosen, and the choice is kept on this device. **The donut** brings back the plain plate. Only the look changes: the rules, the score and the CCN Cloud's replay are the same.
2. **The view** follows the clown, from behind and above at first, and can be moved freely:\
   2.1. **turn and tilt:** drag with two fingers, or with the right mouse button; or the keys Q and E (turn), R and F (tilt);\
   2.2. **nearer or further:** pinch, the mouse wheel, or Z and X;\
   2.3. **Centre view** (or C) puts it back behind him.\
   Running is always relative to the view: "up" on the screen is the way the camera looks.
3. **Start** begins (so does the first touch); **Pause**, the P key, or leaving the page, pauses. **End run** stops and keeps the run as it stands.
4. **Full screen:** on a phone the game fills the screen as soon as it starts; **↩ Page** (top right) brings the page back, with the game paused; **⛶ Full screen** puts it back.
5. **3D** needs WebGL; on a device without it the page says so.

![Clown Run on an iPhone](screenshots/iphone-clownrun-play.png){width=45%} ![The run over](screenshots/iphone-clownrun-over.png){width=45%}

![In the air, and the Jump button filling up again after landing](screenshots/iphone-clownrun-jump.png){width=80%}

![Thrown by the blast: the ragdoll on the glaze](screenshots/desktop-clownrun-ragdoll.png){width=60%}

![Running as one's own character: the ranger, made in the Humanoid Laboratory](screenshots/desktop-clownrun-my-character.png){width=45%} ![A VRM running on the donut (pixiv's VRM 1.0 sample)](screenshots/desktop-clownrun-my-vrm.png){width=45%}

## 3. The score

1. **1 point for every tenth of a second survived** (every third tick): 1800 for the whole round.
2. **100 points** for each pair of sprinkles that crash into each other; **25** for each sprinkle popped by a blast.
3. **Surviving the round:** 500, and 250 for each life left.
4. **The run is recorded step by step:** each change of direction, and each jump, with the tick (a thirtieth of a second) it was made at, and the number of ticks played. The sprinkles come from the run's seed, so the CCN Cloud replays every tick and gives the score that counts. The donut's drips, the still sprinkles, the clown's running and the hoppers' arcs are only the view.
5. **Offline:** the game plays fully offline; finished runs wait on the device until the CCN Cloud can be reached.

## 4. Competitions

As for every CCN game (the Tower of Hanoi guide, section 5). In a round, everyone plays the same level from the same seed: the same sprinkles wake in the same order, though where they wake depends on where the clown is. With equal scores, the earlier run sent ranks first.

## 5. Credits

The clown's figure and movement: X Bot, character and animations from Adobe Mixamo, as distributed with the three.js examples (`kit/models/README.md`); his costume and everything else, CCN's own.

## 6. On a computer

![Clown Run on a computer](screenshots/desktop-clownrun-play.png){width=90%}

## 6. Updating the app

1. **The Update button** is always at the top right of every page. It fetches the newest release of CCN Casual Games at once, without uninstalling: offline it changes nothing and says so; online it replaces the app's files and reloads the page.
2. **What is kept:** your nickname and key, your settings, and your games kept on this device and waiting to be sent.
3. **While a game is running** (its clock ticking) or games are being sent, it asks you to pause or finish first.
4. **Update now:** the app also looks for a new release when it is opened or brought back to the screen, and every half hour; when one is ready the button turns orange and reads *Update now*. It never reloads by itself. The build and the date of the release you have are at the foot of every page.

---
© Computational Classnotes · CC BY-NC-SA 4.0
