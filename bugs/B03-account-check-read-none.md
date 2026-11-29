# B03 · The account check could not see who was signed in

*CCN Casual Games · found 28 November 2026, 22:12 · fixed 28 November 2026, 22:12 · fixed*

1. **Where:** the account check used before any cloud operation
2. **What was seen:** The check read no account although `wolframscript` was signed in.
3. **How it was found:** By Hikari, reading only, with the owner.
4. **Cause:** `$CloudUserID` reads `None` in `wolframscript` even when signed in.
5. **Fix:** The account is read from `$WolframID`, and from the address a name resolves to (`obj/ccn2/…`).
6. **Checked by:** The owner's own session, read only.
7. **Commit:** in the kernel's guard, `b66116f`
8. **Lesson:** Check what a symbol really returns in the place it is used.

---
By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
AI System Programming Laboratory

© Computational Classnotes · CC BY-NC-SA 4.0
