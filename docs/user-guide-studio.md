# Humanoid Laboratory: user guide

*CCN Casual Games · CCNG 1.0a1 · updated 30 November 2026, 04:40 (Europe/Dublin)*

> By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
> AI System Programming Laboratory

Installing on phones, tablets and computers, and the **Update** button, are in [`mobile.md`](mobile.md). The laboratory is part of the same installable app as the games, at https://lossofgenerality.github.io/ccn-casual-games/studio/, and works offline.

## 1. What it is

1. **The Humanoid Laboratory makes humanoid characters** for CCN's games, and for any other 3D program: from a shell, from scratch, or from one of ten dressed samples.
2. **Every character starts from a real human figure with its own rig, the base.** There are three:\
   2.1. **the shells, female and male:** plain human bodies with a generic skin face and simple dark underwear, a 65-bone humanoid skeleton (hips, a three-part spine, neck, head, shoulders, arms, hands with every finger, legs, feet and toes) and thirteen motion-captured motions (idle, walk, jog, sprint, formal walk, jump, dance, talking, crouch, sitting, reaching out, punch, swimming). They are Quaternius' Universal Base Characters and Universal Animation Library, **CC0** (section 7): a character made on a shell can be taken away as a whole 3D figure (section 4.6);\
   2.2. **the mannequin:** the X Bot of Adobe Mixamo, a 67-bone skeleton and seven motions (idle, walk, run, a nod, a shake of the head, a sad pose and a sneak); on it the laboratory also paints clothes and a face. It may be used in the games but not given out (section 7);\
   2.3. **your own VRM** (30 November 2026): a `.vrm` file, VRM 0.x or 1.0, such as a character made in VRoid Studio. It keeps its own face, hair, clothes, materials and expressions; the laboratory gives it the shells' thirteen motions (carried from the shells' skeleton to the VRM's own humanoid bones), its height and a pose by hand, and its **face** (1 December 2026): **Face** chooses among the file's own expressions (neutral, happy, relaxed, surprised, sad, angry), and **Blinks by itself** lets the eyes blink every few seconds. Body sculpting, outfits and accessories are for the shells. The file is read on the device, kept there, and never sent anywhere. Its licence, as its author wrote it in the file, is shown under the base (section 7).
3. **The laboratory changes the figure without changing its file,** in four ways (the third on the mannequin only):\
   3.1. **lengths and widths on the bones:** legs, arms, torso and neck longer or shorter, shoulders and hips wider or narrower, the head larger or smaller, the whole figure taller or shorter; each stretched segment of the skin follows its bone, so no joint opens;\
   3.2. **thickness in the skin's rest pose:** chest and waist, belly, arms and legs, swollen or slimmed smoothly, bending with the joints;\
   3.3. **clothes and face painted on the skin:** top, sleeves, pattern, length (a coat to the knee), belt, trousers, shorts or skirt, shoes, gloves, the hair's colour over the crown, brows, mouth and make-up;\
   3.4. **things fixed to the bones,** which move with them, on every base: eyes (the mannequin's), noses, hair (curls, afro, bun, ponytail, long, spikes, mohawk), hats (cap, top hat, bowler, beanie, hard hat, chef's toque, crown, fire helmet), glasses (round, square, sunglasses, goggles), neckwear (tie, bow tie, scarf, clown ruff), things on the back (backpack, cape, air tank), clown shoes and a skirt. The **cape** is fabric (`kit/cloth.js`, 29 November 2026): a sheet pinned across the shoulders that hangs, swings with every motion, settles when still and keeps out of the body; an exported figure carries the plain stiff cape instead.
4. **On a shell the face is its own and is left as it is,** with its own eyes and brows; the shell's brows are pale, as the pack made them. Its skin can be given another tone.
5. **A character is a small description** (a few hundred bytes of JSON, section 6), never a copy of the figure. The games read the same description and build the same character.

## 2. The screen

1. **On the left, the stage,** with three tabs:\
   2.1. **3D:** the character on a turntable. **Drag** to turn round it (up and down to look from above or below); **pinch** or the **mouse wheel** to come nearer or go further; **two fingers**, the **right mouse button** or **Shift** with a drag, to move the view up and down. **Front, Side, Back, Face** turn the view there. The chip shows the character's height;\
   2.2. **2D sheet:** front, side and back, side by side, in the T-pose (with any turns of the pose), on lines every 25 cm, with the name and height: a reference sheet for drawing or for 2D games;\
   2.3. **2D sprites:** a motion drawn frame by frame (6, 8, 12 or 16 frames; side, front or three-quarter; 128, 192 or 256 pixels a frame), in a grid of up to four a row.
2. **Under the stage:** **Flat colours (2D look)** draws in flat bands of light, as a cartoon (it applies to the 3D view, the sheet and the sprites); **Show the skeleton** draws the bones over the figure.
3. **Undo** and **Redo** (Ctrl+Z, Ctrl+Shift+Z) go back and forth through every change; a run of moves of one slider is one step.
4. **On the right, the character,** in sections that open and close (section 3).
5. **Colours as in the games:** the site draws every game's picture with stronger colour and contrast, so the laboratory shows, and the 2D pictures it makes carry, the same bold colours the character will have in a game.

## 3. Making a character

1. **Name:** the character's name, used in the sheet and in file names.
2. **Start from:** a picture of each sample; a click starts from it (the current character can be had back with Undo):\
   2.1. **From scratch: the shell, female** (where the laboratory opens the first time), **the shell, male**, and **the mannequin** (in a white top and grey trousers), every value at its default; **the peasant** (the female shell in the Peasant outfit) and **the ranger** (the male shell in the Ranger outfit, walking);\
   2.2. on the mannequin, **Mr Pip, the clown** (of Clown Run), **the clerk**, **the chef**, **the scientist**, **the firefighter**, **the runner**, **the explorer**, **the punk guitarist** and **the monarch**;\
   2.3. **🎲 Surprise me:** a character made at random, in bold colours, on the base in hand.
3. **Body:** first the **base figure** (shell, female; shell, male; mannequin; your own VRM), which can be changed at any time (the settings carry over); **⬆ Your own .vrm file…** chooses a VRM and puts it on as the base (choosing another replaces it). On a VRM only the height slider is shown, and the sections for the skin, hair, clothes and accessories are hidden; then twelve sliders, each a share of the base figure's own proportion: height (shown in metres), head size, neck length, shoulder width, torso length, arm length, leg length, hip width, build (chest and waist), belly, arm thickness, leg thickness. **Body as the base** puts all twelve back.
4. **Skin and face** (on a shell, **Skin** only: its tone): skin, eyes, brows and lips colours; the mouth (smile, neutral, grin, open); the nose (as the face, a button, a clown's bulb); make-up (none, blush, freckles, clown greasepaint); eye size.
5. **Hair and hat:** the style and its colour; the hat and its colour.
6. **Clothes.** On a shell: **whole outfits**, the **Peasant** and the **Ranger** (Quaternius' Modular Character Outfits, CC0), in their colour versions (the Peasant in two, the Ranger in two): **Whole outfit** dresses the figure at once; then each part can be chosen alone: **Top**, **Sleeves and hands**, **Trousers**, **Shoes and boots**, and the Ranger's **Hood** and **Pauldron**; parts of different outfits can be mixed. The body under a worn part is hidden; the outfit takes the body's sculpting and moves with every motion; the parts that show skin take the skin's tone. On the mannequin: the top's two colours and pattern (plain, stripes, dots, check, harlequin), sleeves (long, short, none), length (to the waist, or a coat to the knee), a belt; below, trousers, shorts or a skirt, with two colours and a pattern; shoes (shoes, boots, trainers, clown shoes, bare feet) and their colour; gloves and their colour.
7. **Accessories:** glasses and their frames; at the neck; on the back; each with its colour; on a shell also a clown's nose. They are drawn for the mannequin and carried to each shell's own head, chest, hips, hands, feet and eyes, measured from its skin.
8. **Every colour** has a colour picker and, under ▾, a row of quick bold colours (for skin, a row of skin tones).
9. **Motion and pose:**\
   9.1. **Motion:** the clip played, from the base's own (or the T-pose, with no motion). **Freeze the motion** stops it on the moment shown, to pose on it;\
   9.2. **The pose:** choose a bone (grouped as body, left arm, right arm, left leg, right leg) and turn it with three sliders, in degrees: forward and back (x), twist (y), side to side (z). The turns are added on top of the motion, so a character can walk with a raised arm. **Clear this bone** and **Clear the whole pose** take them away.

## 4. Keeping, opening and sharing

1. **The character in hand is kept by itself** on the device, and comes back when the laboratory is opened again.
2. **💾 Keep on this device:** adds it, by name, to the list below (up to 60; a character of the same name is replaced). **Open** brings one back; **Remove** asks first, and takes it from this device only.
3. **⬇ File (.ccnchar.json):** saves the description as a file; **⬆ Open a file** opens one. A file of another kind, or of a newer version than the laboratory reads, is refused with the reason.
4. **🔗 Copy a link to this character:** a link holding the whole description; whoever opens it sees the character in the laboratory. Nothing is sent anywhere: the description is in the link itself.
5. **The 2D pictures:** **⬇ PNG** saves the sheet or the sprites as a picture; for the sprites, **⬇ Frames (JSON)** saves their particulars (section 6.3).
6. **⬇ 3D figure (.glb):** on a shell, the character as a whole 3D figure, for any 3D program or engine (Blender, Unity, Unreal, Godot, three.js …): its skin with the sculpted body baked in, its skeleton at the new lengths, its outfit (the skin under it left out of the file), the accessories on their bones, the skin tone in its texture, and the shell's thirteen motions (their hips raised with the legs), in the T-pose (the pose's turns are not baked); about 3 to 4 MB. A program that wants FBX converts it (Blender does). Not on the mannequin, which may not be given out (section 7).

7. **🎮 Use in the games** (under Save, open and share): makes the character in hand **your character in the games**, Clown Run first. A character on a shell goes as its whole 3D figure (as 4.6, with its outfit and accessories); a VRM as a **lighter copy** of its file, at the height set (1 December 2026): its pictures made at most 512 pixels, so that a phone can hold it (a VRoid character of 48 MB took about 970 MB of graphics memory once drawn; the copy about 140 MB). Your own file is not changed. On a phone the laboratory itself shows such a lighter copy too. It is kept on this device only (the browser's IndexedDB) and never sent anywhere; **Forget it** takes it away, and the games use their own characters again. The mannequin cannot go, as it may not be given out. In a game only the look changes: the rules, the score and the CCN Cloud's replay are the same for every runner.

![A VRM of one's own in the laboratory (pixiv's VRM 1.0 sample)](screenshots/desktop-studio-vrm.png){width=80%}

## 5. Phones and tablets

1. The stage comes first, the sections under it; every control is large enough for a finger.
2. On the stage: one finger turns round the character, two fingers pinch to zoom and move up and down.
3. The laboratory needs 3D (WebGL); on a device without it the page says so.

## 6. For game makers: the description and the builder

1. **The description** (`kit/character-spec.js`), for example:
```json
{ "format": "ccn-character", "version": 1, "name": "Chef Amara", "base": "xbot",
  "body": { "height": 1, "head": 1, "neck": 1, "shoulders": 1, "torso": 1, "arms": 1, "legs": 1, "hips": 1,
            "build": 1.15, "belly": 1.3, "armGirth": 1, "legGirth": 1 },
  "colours": { "skin": "#7a4a2a", "top": "#ffffff", "bottom": "#17202b", "…": "…" },
  "top": { "pattern": "plain", "sleeves": "long", "length": "waist", "belt": false },
  "bottom": { "style": "trousers", "pattern": "check" }, "shoes": "shoes", "gloves": false,
  "face": { "mouth": "grin", "makeup": "none", "nose": "none", "eyeSize": 1 },
  "hair": "short", "hat": "chef", "glasses": "none", "neckwear": "scarf", "back": "none",
  "motion": "idle", "pose": { "LeftArm": [0, 0, -60] } }
```
   1.1. `BODY`, `CHOICES`, `COLOURS` and `POSE_BONES` list every value and range;\
   1.2. `normalise(any)` is the one gate: anything in, a whole and valid description out (numbers clamped, unknown choices and bones dropped or set to the first value, colours checked); it never throws;\
   1.3. `blank()`, `random(seed)`, `same(a, b)`, `toText(spec)`, `fromText(text)` (gives `{ok, spec}` or `{ok: false, error}`);\
   1.4. the samples are in `kit/character-samples.js` (`SAMPLES`).
2. **The builder** (`kit/character.js`; the page needs the site's import map for `three`):
```js
import { loadBase, makeCharacter } from '../../kit/character.js';
const base = await loadBase(spec.base);           // 'shell-female', 'shell-male' or 'xbot', loaded once
const hero = makeCharacter(base, spec);           // spec: any description on that base
scene.add(hero.root);                             // stands on y = 0, facing +z
hero.setMotion('run');                            // or 'tpose'
// every frame:
hero.update(dt);                                  // the clip, then the proportions and the pose
hero.apply(otherSpec);                            // change it at any time
```
   2.1. also `setStyle('toon' | 'standard')`, `setPaused(bool)`, `seek(seconds)`, `clipLength()`, `height()` (metres), `base`, `baseHeight`, `exportable`, `exportGLB()` (an ArrayBuffer; the shells only), `bones` (by role, the same on every base: `Hips`, `Spine`, `Spine1`, `Spine2`, `Neck`, `Head`, `LeftShoulder`, `LeftArm`, `LeftForeArm`, `LeftHand`, `LeftUpLeg`, `LeftLeg`, `LeftFoot`, `LeftToeBase`, and the right side; every other bone under its own name), `dispose()`;\
   2.2. any number of characters may share one base; each is its own clone;\
   2.3. `BASES` gives each base's files and bone roles; `MOTIONS_OF` (in `character-spec.js`) the motions of each base; a motion a base has not is played as idle.
3. **The sprites' particulars** (`⬇ Frames (JSON)`): `format` "ccn-sprites", the character's name, `motion`, `view`, `frames`, `columns`, `rows`, `frameWidth`, `frameHeight`, `seconds` (the clip's length), `fps`, `image` (the PNG's file name) and the whole description.
4. **Tests:** `node tests/character-spec.test.mjs` (the description, 295 checks); `python3 tests/character-steady.py` (in a browser: the proportions stay steady through 600 frames of every motion of every base; bug B21).

## 7. The figures and their licences

0a. **The outfits:** Modular Character Outfits – Fantasy, by **Quaternius**, **CC0 1.0** (`kit/models/outfits/`; `kit/models/README.md`), so a character wearing one may be exported whole too.
0. **The shells and their motions:** Universal Base Characters and the Universal Animation Library, by **Quaternius** (quaternius.com), **CC0 1.0**, public domain: free to use, change and give out, in any project, commercial included (`kit/models/shell-female.glb`, `shell-male.glb`, `shell-motions.json`; `kit/models/README.md`). This is why a character on a shell may be exported whole.
1. **X Bot,** character and animations from **Adobe Mixamo**, as distributed with the three.js examples (`kit/models/xbot.glb`, `kit/models/README.md`). Mixamo's terms allow its use, royalty-free, inside a project such as these games, but not its redistribution as a standalone asset. For that reason the laboratory exports descriptions and 2D pictures, never the 3D figure.
2. three.js r186, MIT licence. **three-vrm** 3.6.0 by pixiv Inc., MIT licence (`kit/three-vrm/`), reads the VRM files; it is the published file, byte for byte (`tools/verify_three.sh`).
3. **Your own VRM** is yours, or its author's: the laboratory reads its licence from the file (who may use it as an avatar, whether violent, sexual or commercial use is allowed, whether it may be passed on or changed, and a link to its terms) and shows it. Use it only as its author allows; a character you made yourself, in your own account, is yours. A VRM is never exported by the laboratory and never leaves the device.

---
By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
AI System Programming Laboratory

© Computational Classnotes · CC BY-NC-SA 4.0
