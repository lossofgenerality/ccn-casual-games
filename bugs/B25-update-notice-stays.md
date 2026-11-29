# B25 · The update notice stayed on the screen

*CCN Casual Games · found 29 November 2026, 23:01 · fixed 29 November 2026, 23:05 · fixed*

1. **Where:** the Update button's notice (`kit/update.js`), on every page.
2. **What was seen:** the black notice about an update stayed on the screen; only reloading the page took it away. The owner asked for a life of 3 to 4 seconds.
3. **How it was found:** the owner (23:01), after several updates.
4. **Cause:** not reproduced in headless Chrome, where the notice hid after its 5 to 10 seconds; the notice was hidden only by its `hidden` attribute and by one timer, and "Updating…" had no timer at all, waiting for a reload that might not come.
5. **Fix:** every notice lives 3.5 seconds; a tap closes it; "Updating…" goes after 15 seconds even without a reload; it is hidden both by the attribute and by `display: none`, so no page's styles can keep it showing.
6. **Checked by:** the notice after an update on the home page, the laboratory and a game: shown, and gone within 4.2 seconds.
7. **Commit:** this fix's commit.

---
By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
AI System Programming Laboratory

© Computational Classnotes · CC BY-NC-SA 4.0
