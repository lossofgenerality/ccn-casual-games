# B11 · A new build did not show on the page

*CCN Casual Games · found 29 November 2026, 04:14 · fixed 29 November 2026, 04:16 · fixed*

1. **Where:** the offline cache (`sw.js`), every page
2. **What was seen:** "It is not yet in the page": the release was live, the page showed the old one.
3. **How it was found:** The owner (R72).
4. **Cause:** The service worker served the stored copy first.
5. **Fix:** Online, the network first (revalidated); the stored copy only offline, or after 4 seconds without an answer: a new build shows on the first reload. (The Update button came later, at 14:38.)
6. **Checked by:** Reloaded after a release.
7. **Commit:** `f757c09`
8. **Lesson:** Cache for offline, not instead of online.

---
By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
AI System Programming Laboratory

© Computational Classnotes · CC BY-NC-SA 4.0
