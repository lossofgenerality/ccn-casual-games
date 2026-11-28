#!/usr/bin/env python3
"""Stamps the build: the UTC time now, YYYY.MM.DD-HHMM, into kit/version.js (APP_BUILD) and sw.js (BUILD),
so that every page's footer shows it and installed copies take the new pages. Run before every commit that changes a page.
(c) Computational Classnotes · CC BY-NC-SA 4.0"""
import datetime, pathlib, re
root = pathlib.Path(__file__).resolve().parent.parent
stamp = datetime.datetime.now(datetime.timezone.utc).strftime('%Y.%m.%d-%H%M')
for name, pat in (('kit/version.js', r"(APP_BUILD = ')[^']*(')"), ('sw.js', r"(const BUILD = ')[^']*(')")):
    p = root / name
    p.write_text(re.sub(pat, r'\g<1>' + stamp + r'\g<2>', p.read_text()))
print(stamp)
