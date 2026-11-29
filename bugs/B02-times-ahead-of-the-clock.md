# B02 · Times written ahead of the clock

*CCN Casual Games · found 28 November 2026, 14:55 · fixed 28 November 2026, 14:55 · fixed*

1. **Where:** the first documents and the kernel's cell
2. **What was seen:** "15:05" and "15:30" written into the record, the documents and the kernel when the true time was earlier.
3. **How it was found:** By Hikari, before the release.
4. **Cause:** Times were written from expectation, not read from the clock.
5. **Fix:** Every time is now read from the clock; the documents and the kernel carry the true times (the kernel's cell 14:50 UTC; build 2026.11.28-1450).
6. **Checked by:** The release's own stamps.
7. **Commit:** `3df0c07`, `cb0d87c`
8. **Lesson:** A time is read, never guessed.

---
By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
AI System Programming Laboratory

© Computational Classnotes · CC BY-NC-SA 4.0
