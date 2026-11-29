// CCN Casual Games · the release manifest: the SHA-256 of every file the site serves, for one build, and one Merkle root over them.
// The root is what goes on a ledger (the CCN blockchain; others besides, as the owner decides: 29 November 2026, 21:49). Anyone
// can then take the files their browser received, hash them, rebuild the root with this same script, and compare it with the one
// written on the ledger at release time: the same root means the very files released, unchanged since.
//   node tools/release_manifest.mjs            writes releases/manifests/<build>.json and prints the root
//   node tools/release_manifest.mjs --check F  checks the files here against the manifest F
// The Merkle tree: leaves are SHA-256("leaf:" + path + ":" + sha256(file)) in path order; a node is SHA-256("node:" + left + right),
// an odd one out going up as it is. © Computational Classnotes · CC BY-NC-SA 4.0
import { readFileSync, writeFileSync, readdirSync, statSync, mkdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createHash } from 'node:crypto';

const ROOT = new URL('..', import.meta.url).pathname;
const SKIP = new Set(['.git', '.github', 'node_modules', 'tests', 'tools', 'kernel', 'docs', 'releases', 'bugs', 'admin', '_to_delete']);
const sha = (b) => createHash('sha256').update(b).digest('hex');
const files = [];
(function walk(d) {
  for (const n of readdirSync(d).sort()) {
    if (SKIP.has(n) || n.startsWith('.')) continue;
    const p = join(d, n);
    if (statSync(p).isDirectory()) walk(p); else if (!/\.(md|pdf)$/.test(n) || p.includes('/kit/three/')) files.push(p);
  }
})(ROOT);
const rows = files.map((f) => ({ path: relative(ROOT, f), sha256: sha(readFileSync(f)), bytes: statSync(f).size })).sort((a, b) => (a.path < b.path ? -1 : 1));
function merkle(leaves) {
  let level = leaves.map((r) => sha(`leaf:${r.path}:${r.sha256}`));
  while (level.length > 1) {
    const up = [];
    for (let i = 0; i < level.length; i += 2) up.push(i + 1 < level.length ? sha('node:' + level[i] + level[i + 1]) : level[i]);
    level = up;
  }
  return level[0];
}
const build = /APP_BUILD = '([^']+)'/.exec(readFileSync(join(ROOT, 'kit/version.js'), 'utf8'))[1];
if (process.argv[2] === '--check') {
  const m = JSON.parse(readFileSync(process.argv[3], 'utf8')), here = new Map(rows.map((r) => [r.path, r.sha256]));
  const diff = m.files.filter((r) => here.get(r.path) !== r.sha256).map((r) => r.path);
  console.log(diff.length ? `${diff.length} file(s) differ from build ${m.build}:\n${diff.join('\n')}` : `every file is as released in build ${m.build}; root ${m.root}`);
  process.exit(diff.length ? 1 : 0);
}
const root = merkle(rows);
const out = { format: 'ccng-release-manifest-1', build, site: 'https://lossofgenerality.github.io/ccn-casual-games/', root, count: rows.length, files: rows,
  about: 'SHA-256 of every file the site serves for this build; root = Merkle root as described in tools/release_manifest.mjs. © Computational Classnotes · CC BY-NC-SA 4.0' };
mkdirSync(join(ROOT, 'releases/manifests'), { recursive: true });
writeFileSync(join(ROOT, `releases/manifests/${build}.json`), JSON.stringify(out, null, 1));
console.log(`build ${build}: ${rows.length} files, root ${root}`);
