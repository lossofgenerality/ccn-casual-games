#!/usr/bin/env python3
"""Stamps the build: the UTC time now, YYYY.MM.DD-HHMM, into kit/version.js (APP_BUILD) and sw.js (BUILD),
so that every page's footer shows it and installed copies take the new pages. Run before every commit that changes a page.
(c) Computational Classnotes · CC BY-NC-SA 4.0"""
import datetime, pathlib, re, subprocess
root = pathlib.Path(__file__).resolve().parent.parent
stamp = datetime.datetime.now(datetime.timezone.utc).strftime('%Y.%m.%d-%H%M')
for name, pat in (('kit/version.js', r"(APP_BUILD = ')[^']*(')"), ('sw.js', r"(const BUILD = ')[^']*(')")):
    p = root / name
    p.write_text(re.sub(pat, r'\g<1>' + stamp + r'\g<2>', p.read_text()))
print(stamp)
# the release manifest of this build: the SHA-256 of every served file and their Merkle root, for the ledger (tools/release_manifest.mjs)
try: print(subprocess.run(['node', str(root / 'tools/release_manifest.mjs')], capture_output=True, text=True, check=True).stdout.strip())
except Exception as e: print('release manifest not made:', e)
