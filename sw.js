// CCN Casual Games · the service worker: keeps every page and script on the device, so that the games play offline.
// Online it fetches fresh copies first (revalidated with the server), so a new build shows at once.
// The CCN Cloud is never cached: its calls always go to the network.
// The cache's name carries the build, so a new build replaces the old pages (tools/stamp_build.py stamps it).
// © Computational Classnotes · CC BY-NC-SA 4.0
const BUILD = '2026.12.03-0314';
const CACHE = 'ccng-' + BUILD;
const SHELL = [
  './', 'index.html', 'ranking.html', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/icon-180.png',
  'kit/ccng.css', 'kit/config.js', 'kit/version.js', 'kit/rng.js', 'kit/kernel.js', 'kit/player.js', 'kit/queue.js', 'kit/rounds.js', 'kit/ui.js', 'kit/home.js', 'kit/ranking.js', 'kit/puzzles.js', 'kit/starter.js', 'kit/play-common.js', 'kit/k3d.js', 'kit/update.js', 'kit/playmode.js', 'kit/controls.js', 'kit/recorder.js', 'kit/three-recorder/ccn-three-recorder.js', 'kit/three-recorder/ccn-three-recorder.css', 'kit/ragdoll.js', 'kit/safety-page.js', 'kit/session-audit.js', 'kit/cloth.js', 'safety.html', 'learn/torus/', 'learn/torus/index.html', 'learn/torus/torus.js', 'learn/torus/torus.css', 'games/clownrun/cover-clown.png', 'games/busylanes/', 'games/busylanes/index.html', 'games/busylanes/busylanes.js', 'games/busylanes/busylanes.css', 'games/busylanes/busylanes-rules.js', 'games/twistcube/', 'games/twistcube/index.html', 'games/twistcube/twistcube.js', 'games/twistcube/twistcube.css', 'games/twistcube/twistcube-rules.js', 'kit/sound.js', 'kit/three/three.module.min.js', 'kit/three/GLTFLoader.min.js',
  'games/hanoi/', 'games/hanoi/index.html', 'games/hanoi/hanoi.css', 'games/hanoi/hanoi.js', 'games/hanoi/hanoi-rules.js',
  'games/life/', 'games/life/index.html', 'games/life/life.css', 'games/life/life.js', 'games/life/life-rules.js',
  'games/mines/', 'games/mines/index.html', 'games/mines/mines.css', 'games/mines/mines.js', 'games/mines/mines-rules.js',
  'games/sudoku/', 'games/sudoku/index.html', 'games/sudoku/sudoku.css', 'games/sudoku/sudoku.js', 'games/sudoku/sudoku-rules.js',
  'games/nonograms/', 'games/nonograms/index.html', 'games/nonograms/nonograms.css', 'games/nonograms/nonograms.js', 'games/nonograms/nonogram-rules.js',
  'games/doubles/', 'games/doubles/index.html', 'games/doubles/doubles.css', 'games/doubles/doubles.js', 'games/doubles/doubles-rules.js',
  'games/snake/', 'games/snake/index.html', 'games/snake/snake.css', 'games/snake/snake.js', 'games/snake/snake-rules.js',
  'games/tangram/', 'games/tangram/index.html', 'games/tangram/tangram.css', 'games/tangram/tangram.js', 'games/tangram/tangram-rules.js',
  'games/ringtower/', 'games/ringtower/index.html', 'games/ringtower/ringtower.css', 'games/ringtower/ringtower.js', 'games/ringtower/ringtower-rules.js',
  'games/skystack/', 'games/skystack/index.html', 'games/skystack/skystack.css', 'games/skystack/skystack.js', 'games/skystack/skystack-rules.js',
  'games/spiraldrop/', 'games/spiraldrop/index.html', 'games/spiraldrop/spiraldrop.css', 'games/spiraldrop/spiraldrop.js', 'games/spiraldrop/spiraldrop-rules.js',
  'games/neonslope/', 'games/neonslope/index.html', 'games/neonslope/neonslope.css', 'games/neonslope/neonslope.js', 'games/neonslope/neonslope-rules.js',
  'games/kirakirahop/', 'games/kirakirahop/index.html', 'games/kirakirahop/kirakirahop.css', 'games/kirakirahop/kirakirahop.js', 'games/kirakirahop/kirakirahop-rules.js', 'games/kirakirahop/creatures3d.js',
  'games/fluidmaze/', 'games/fluidmaze/index.html', 'games/fluidmaze/fluidmaze.css', 'games/fluidmaze/fluidmaze.js', 'games/fluidmaze/fluidmaze-rules.js',
  'games/tiltmaze/', 'games/tiltmaze/index.html', 'games/tiltmaze/tiltmaze.css', 'games/tiltmaze/tiltmaze.js', 'games/tiltmaze/tiltmaze-rules.js',
  'games/crumple/', 'games/crumple/index.html', 'games/crumple/crumple.css', 'games/crumple/crumple.js', 'games/crumple/crumple-rules.js', 'games/crumple/monster.js', 'games/crumple/tracks.js',
  'games/crumple/models/sports-car.glb', 'games/crumple/models/suv.glb', 'games/crumple/models/fire-truck.glb', 'games/crumple/models/bus.glb',
  'games/skyflyer/', 'games/skyflyer/index.html', 'games/skyflyer/skyflyer.css', 'games/skyflyer/skyflyer.js', 'games/skyflyer/skyflyer-rules.js',
  'games/blockbreaker/', 'games/blockbreaker/index.html', 'games/blockbreaker/blockbreaker.css', 'games/blockbreaker/blockbreaker.js', 'games/blockbreaker/blockbreaker-rules.js',
  'games/clownrun/', 'games/clownrun/index.html', 'games/clownrun/clownrun.css', 'games/clownrun/clownrun.js', 'games/clownrun/clownrun-rules.js',
  'studio/', 'studio/index.html', 'studio/studio.css', 'studio/studio.js', 'kit/character.js', 'kit/character-spec.js', 'kit/character-samples.js', 'kit/character-vrm.js', 'kit/my-character.js', 'kit/vrm-shrink-worker.js', 'kit/three-vrm/three-vrm.module.min.js',
  'kit/models/outfits/female_peasant.glb', 'kit/models/outfits/male_peasant.glb', 'kit/models/outfits/female_ranger.glb', 'kit/models/outfits/male_ranger.glb', 'kit/models/outfits/peasant-1.jpg', 'kit/models/outfits/peasant-2.jpg', 'kit/models/outfits/ranger-1.jpg', 'kit/models/outfits/ranger-3.jpg', 'kit/models/outfits/peasant-normal.jpg', 'kit/models/outfits/ranger-normal.jpg', 'kit/models/outfits/regular-female-skin.jpg', 'kit/models/outfits/regular-male-skin.jpg',
  'kit/models/shell-female.glb', 'kit/models/shell-male.glb', 'kit/models/shell-motions.json', 'kit/three/addons/exporters/GLTFExporter.js',
  'kit/models/xbot.glb', 'kit/three/addons/loaders/GLTFLoader.js', 'kit/three/addons/utils/BufferGeometryUtils.js', 'kit/three/addons/utils/SkeletonUtils.js',
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('ccng-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;   // the CCN Cloud: always the network
  if (url.searchParams.has('ccng-net')) return;   // the Update button's checks (kit/update.js): the network only, never the copy kept
  // Online, the network first (a new build shows at once, with no second reload); offline, or after 4 seconds without an answer, the copy kept.
  const kept = () => caches.match(e.request, { ignoreSearch: true });
  e.respondWith(new Promise((resolve) => {
    let done = false;
    const fallback = () => kept().then((hit) => { if (!done && hit) { done = true; resolve(hit); } });
    const timer = setTimeout(fallback, 4000);
    fetch(e.request, { cache: 'no-cache' }).then((res) => {
      clearTimeout(timer);
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
      if (!done) { done = true; resolve(res); }
    }).catch(() => { clearTimeout(timer); kept().then((hit) => { if (!done) { done = true; resolve(hit || Response.error()); } }); });
  }));
});
