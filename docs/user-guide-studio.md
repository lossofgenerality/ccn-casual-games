# Humanoid Laboratory: user guide

*CCN Casual Games · CCNG 1.0a1 · updated 29 November 2026, 16:50 (Europe/Dublin)*

> By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
> AI System Programming Laboratory

Installing on phones, tablets and computers, and the **Update** button, are in [`mobile.md`](mobile.md). The laboratory is part of the same installable app as the games, at https://lossofgenerality.github.io/ccn-casual-games/studio/, and works offline.

## 1. What it is

1. **The Humanoid Laboratory makes humanoid characters** for CCN's games: from one of ten samples, or from scratch.
2. **Every character is one real human figure, with its own rig:** a 67-bone skeleton (hips, a three-part spine, neck, head, shoulders, arms, hands with every finger, legs, feet and toes) and seven motion-captured clips (idle, walk, run, a nod, a shake of the head, a sad pose and a sneak). The figure is the X Bot, from Adobe Mixamo (section 7).
3. **The laboratory changes the figure without changing its file,** in four ways:\
   3.1. **lengths and widths on the bones:** legs, arms, torso and neck longer or shorter, shoulders and hips wider or narrower, the head larger or smaller, the whole figure taller or shorter; each stretched segment of the skin follows its bone, so no joint opens;\
   3.2. **thickness in the skin's rest pose:** chest and waist, belly, arms and legs, swollen or slimmed smoothly, bending with the joints;\
   3.3. **clothes and face painted on the skin:** top, sleeves, pattern, length (a coat to the knee), belt, trousers, shorts or skirt, shoes, gloves, the hair's colour over the crown, brows, mouth and make-up;\
   3.4. **things fixed to the bones,** which move with them: eyes, noses, hair (curls, afro, bun, ponytail, long, spikes, mohawk), hats (cap, top hat, bowler, beanie, hard hat, chef's toque, crown, fire helmet), glasses (round, square, sunglasses, goggles), neckwear (tie, bow tie, scarf, clown ruff), things on the back (backpack, cape, air tank), clown shoes and a skirt.
4. **A character is a small description** (a few hundred bytes of JSON, section 6), never a copy of the figure. The games read the same description and build the same character.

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
   2.1. **From scratch:** the plain figure, every value at its default, in a white top and grey trousers;\
   2.2. **Mr Pip, the clown** (of Clown Run), **the clerk**, **the chef**, **the scientist**, **the firefighter**, **the runner**, **the explorer**, **the punk guitarist** and **the monarch**;\
   2.3. **🎲 Surprise me:** a character made at random, in bold colours.
3. **Body:** twelve sliders, each a share of the base figure's own proportion: height (shown in metres), head size, neck length, shoulder width, torso length, arm length, leg length, hip width, build (chest and waist), belly, arm thickness, leg thickness. **Body as the base** puts all twelve back.
4. **Skin and face:** skin, eyes, brows and lips colours; the mouth (smile, neutral, grin, open); the nose (as the face, a button, a clown's bulb); make-up (none, blush, freckles, clown greasepaint); eye size.
5. **Hair and hat:** the style and its colour; the hat and its colour.
6. **Clothes:** the top's two colours and pattern (plain, stripes, dots, check, harlequin), sleeves (long, short, none), length (to the waist, or a coat to the knee), a belt; below, trousers, shorts or a skirt, with two colours and a pattern; shoes (shoes, boots, trainers, clown shoes, bare feet) and their colour; gloves and their colour.
7. **Accessories:** glasses and their frames; at the neck; on the back; each with its colour.
8. **Every colour** has a colour picker and, under ▾, a row of quick bold colours (for skin, a row of skin tones).
9. **Motion and pose:**\
   9.1. **Motion:** the clip played (or the T-pose, with no motion). **Freeze the motion** stops it on the moment shown, to pose on it;\
   9.2. **The pose:** choose a bone (grouped as body, left arm, right arm, left leg, right leg) and turn it with three sliders, in degrees: forward and back (x), twist (y), side to side (z). The turns are added on top of the motion, so a character can walk with a raised arm. **Clear this bone** and **Clear the whole pose** take them away.

## 4. Keeping, opening and sharing

1. **The character in hand is kept by itself** on the device, and comes back when the laboratory is opened again.
2. **💾 Keep on this device:** adds it, by name, to the list below (up to 60; a character of the same name is replaced). **Open** brings one back; **Remove** asks first, and takes it from this device only.
3. **⬇ File (.ccnchar.json):** saves the description as a file; **⬆ Open a file** opens one. A file of another kind, or of a newer version than the laboratory reads, is refused with the reason.
4. **🔗 Copy a link to this character:** a link holding the whole description; whoever opens it sees the character in the laboratory. Nothing is sent anywhere: the description is in the link itself.
5. **The 2D pictures:** **⬇ PNG** saves the sheet or the sprites as a picture; for the sprites, **⬇ Frames (JSON)** saves their particulars (section 6.3).
6. **Nothing exports the 3D figure itself** (section 7).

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
const gltf = await loadBase();                    // the X Bot, loaded once
const hero = makeCharacter(gltf, spec);           // spec: any description
scene.add(hero.root);                             // stands on y = 0, facing +z
hero.setMotion('run');                            // or 'tpose'
// every frame:
hero.update(dt);                                  // the clip, then the proportions and the pose
hero.apply(otherSpec);                            // change it at any time
```
   2.1. also `setStyle('toon' | 'standard')`, `setPaused(bool)`, `seek(seconds)`, `clipLength()`, `height()` (metres), `bones` (by name, such as `bones.RightHand`, to hold things), `dispose()`;\
   2.2. any number of characters may share one `gltf`; each is its own clone.
3. **The sprites' particulars** (`⬇ Frames (JSON)`): `format` "ccn-sprites", the character's name, `motion`, `view`, `frames`, `columns`, `rows`, `frameWidth`, `frameHeight`, `seconds` (the clip's length), `fps`, `image` (the PNG's file name) and the whole description.
4. **Tests:** `node tests/character-spec.test.mjs` (284 checks).

## 7. The figure and its licence

1. **X Bot,** character and animations from **Adobe Mixamo**, as distributed with the three.js examples (`kit/models/xbot.glb`, `kit/models/README.md`). Mixamo's terms allow its use, royalty-free, inside a project such as these games, but not its redistribution as a standalone asset. For that reason the laboratory exports descriptions and 2D pictures, never the 3D figure.
2. three.js r186, MIT licence.

---
By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
AI System Programming Laboratory

© Computational Classnotes · CC BY-NC-SA 4.0
