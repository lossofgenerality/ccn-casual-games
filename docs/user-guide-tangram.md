# Tangram: user guide

*CCN Casual Games · CCNG 1.0a1 · updated 28 November 2026, 20:51 (Europe/Dublin)*

> By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
> AI System Programming Laboratory

## 1. The game

1. **Seven pieces:** two large triangles, a middle triangle, two small triangles, a square and a parallelogram, which together make a square.
2. **A dark silhouette:** fill it with all seven pieces, none overlapping. Pieces may be turned, and the parallelogram flipped.
3. **Puzzles:** *The square*, always on the device; and *Shapes*, silhouettes the CCN Cloud builds from a seed by joining the seven pieces edge to edge. The device receives only a shape's outline, never how its pieces lie, and any arrangement that fills it is right.

## 2. Playing

1. **Drag a piece** from the tray onto the silhouette. On letting go, the piece **snaps** so that one of its corners sits exactly on the nearest corner, or lattice point along an edge, of the silhouette or of another piece.
2. **Choose a piece** with a tap; then **⟲** and **⟳** turn it by an eighth of a full turn; **⇋** flips the parallelogram. A piece on the silhouette is put down again where it was, turned.
3. **Drag a piece back to the tray** to take it off the silhouette.
4. **Keys:** R turns, Shift+R turns back, F flips.

![Tangram on an iPhone](screenshots/iphone-tangram-play.png){width=32%} ![The square, filled](screenshots/pixel-tangram-solved.png){width=32%}

## 3. The score, and the exact check

1. **Placements count:** each time a piece is put on the silhouette, or turned or flipped there, is one placement.
2. **Score:** 7000 ÷ placements, rounded down: a perfect game, each piece put down once in its place, scores 1000.
3. **Exact positions:** every corner lies at a point whose coordinates are whole numbers plus whole multiples of √2⁄2, so each placement is recorded exactly, with no rounding.
4. **The CCN Cloud checks exactly,** in the Wolfram Language, with √2 kept as √2, that no two pieces overlap and that each lies wholly in the silhouette; since the pieces' areas add up to the silhouette's, they then fill it. The device makes the same check only approximately, to notice when you have finished.

## 4. Offline, and competitions

1. **Offline:** the square always plays; shapes come from the CCN Cloud and a few are kept on the device, as for Sudoku (its guide, section 4).
2. **Competitions:** as for every CCN game (the Tower of Hanoi guide, section 5); in a round, everyone has the same silhouette.

## 5. On a computer

![Tangram on a computer](screenshots/desktop-tangram-play.png){width=90%}

*The screenshots were made with a silhouette made by the tested kernel, run on the owner's Mac.*

## 6. Updating the app

1. **The Update button** is always at the top right of every page. It fetches the newest release of CCN Casual Games at once, without uninstalling: offline it changes nothing and says so; online it replaces the app's files and reloads the page.
2. **What is kept:** your nickname and key, your settings, and your games kept on this device and waiting to be sent.
3. **While a game is running** (its clock ticking) or games are being sent, it asks you to pause or finish first.
4. **Update now:** the app also looks for a new release when it is opened or brought back to the screen, and every half hour; when one is ready the button turns orange and reads *Update now*. It never reloads by itself. The build and the date of the release you have are at the foot of every page.

---
© Computational Classnotes · CC BY-NC-SA 4.0
