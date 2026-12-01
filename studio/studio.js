// CCN Casual Games · Humanoid Laboratory: humanoid characters made from a sample or from scratch, in 3D, with a 2D sheet and sprites.
// The character is a description (kit/character-spec.js); kit/character.js makes it into the rigged figure, here and in the games.
// Everything runs on the device; characters are kept in local storage, in files, or in a link. Nothing is sent anywhere.
// © Computational Classnotes · CC BY-NC-SA 4.0
import * as THREE from 'three';
import { el, footer, offlineReady } from '../kit/ui.js';
import { BODY, CHOICES, COLOURS, POSE_BONES, MOTIONS_OF, PAINTED, OWN_LOOK, WEAR_SLOTS, blank, normalise, toText, fromText, random, same } from '../kit/character-spec.js';
import { SAMPLES } from '../kit/character-samples.js';
import { loadBase, makeCharacter } from '../kit/character.js';
import { keepVRMFile, keepPlayer, getPlayer, forgetPlayer } from '../kit/my-character.js';

const $ = (id) => document.getElementById(id);
const STORE = 'ccng-characters', DRAFT = 'ccng-character-draft', MAX_KEPT = 60;
const BOLD = ['#ff0a2a', '#ff2e7a', '#ff7a00', '#ffc400', '#ffe600', '#00c853', '#00b8a3', '#1f6bff', '#0b3dff', '#7a2cff', '#ffffff', '#c0c8d0', '#5b6672', '#17202b', '#3a2414', '#7b4a1e'];
const SKINS = ['#f6d3b8', '#f2c2a0', '#e8b48f', '#c98e66', '#a0673f', '#7a4a2a', '#4f2f1c', '#ffffff', '#9be7b0', '#8fd3ff'];
const say = (t) => { $('note').textContent = t; clearTimeout(say.t); say.t = setTimeout(() => { $('note').textContent = ''; }, 4000); };
const store = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } } };

// ---------------------------------------------------------------- the description, with undo
let spec = startingSpec(), past = [], future = [], view = '3d';
function startingSpec() {
  const m = /[#&]c=([A-Za-z0-9_-]+)/.exec(location.hash);
  if (m) { try { const r = fromText(decodeURIComponent(escape(atob(m[1].replace(/-/g, '+').replace(/_/g, '/'))))); if (r.ok) return r.spec; } catch { /* a damaged link: the draft instead */ } }
  const d = store.get(DRAFT, null); return d ? normalise(d) : normalise(SAMPLES[0].spec);
}
/** Changes the description: `fn` edits a copy; the old one goes on the undo list (a run of slider moves is one step). */
function change(fn, { merge = false } = {}) {
  const next = structuredClone(spec); fn(next); const n = normalise(next);
  if (same(n, spec)) return;
  if (!merge || !change.merging) { past.push(spec); if (past.length > 200) past.shift(); }
  future = []; spec = n; change.merging = merge; changed();
}
addEventListener('pointerup', () => { change.merging = false; });
function changed({ rebuild = false } = {}) {
  store.set(DRAFT, spec);
  if (ch && ch.base !== spec.base) { useBase(spec.base); rebuild = true; } else ch?.apply(spec);
  if (rebuild || builtFor !== spec.base) buildControls(); else syncControls();
  $('height').textContent = `${(ch ? ch.height() : 1.81).toFixed(2)} m tall`;
  $('undo').disabled = !past.length; $('redo').disabled = !future.length;
  if (view !== '3d') draw2d();
}
function undo() { if (!past.length) return; future.push(spec); spec = past.pop(); changed({ rebuild: true }); }
function redo() { if (!future.length) return; past.push(spec); spec = future.pop(); changed({ rebuild: true }); }
$('undo').onclick = undo; $('redo').onclick = redo;
addEventListener('keydown', (e) => {
  if (e.target.closest('input[type=text], input:not([type]), textarea')) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
});

// ---------------------------------------------------------------- the stage
const canvas = $('scene');
let renderer = null;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }); } catch { /* no WebGL */ }
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 0.8, 0.05, 60);
function backdrop(top = '#2b6cff', mid = '#7fb2ff', low = '#ffd0e4') {
  const c = document.createElement('canvas'); c.width = 2; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, top); gr.addColorStop(0.6, mid); gr.addColorStop(1, low); g.fillStyle = gr; g.fillRect(0, 0, 2, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function lights(sc) {
  sc.add(new THREE.HemisphereLight(0xffffff, 0x8a7a66, 1.1));
  const sun = new THREE.DirectionalLight(0xffffff, 2.4); sun.position.set(3, 6, 5); sc.add(sun);
  const rim = new THREE.DirectionalLight(0xffe0f0, 1.1); rim.position.set(-4, 3, -4); sc.add(rim);
}
scene.background = backdrop(); lights(scene);
const floor = new THREE.Mesh(new THREE.CircleGeometry(1.4, 48), new THREE.MeshStandardMaterial({ color: 0xffc400, roughness: 0.8 }));
floor.rotation.x = -Math.PI / 2; scene.add(floor);
const ring = new THREE.Mesh(new THREE.RingGeometry(1.4, 1.5, 64), new THREE.MeshStandardMaterial({ color: 0xff2e7a, roughness: 0.6 }));
ring.rotation.x = -Math.PI / 2; ring.position.y = 0.002; scene.add(ring);
if (renderer) { renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); renderer.toneMapping = THREE.NeutralToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace; }
else { canvas.hidden = true; $('no3d').hidden = false; }

// the orbit camera: one finger or the mouse turns round the figure; two fingers or the wheel zoom (and two fingers move up and down)
const orbit = { yaw: 0.5, pitch: 0.12, dist: 4.6, y: 0.95, goal: null };
function placeCamera() {
  const { yaw, pitch, dist, y } = orbit;
  camera.position.set(Math.sin(yaw) * Math.cos(pitch) * dist, y + Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist);
  camera.lookAt(0, y, 0);
}
const pts = new Map(); let pinch = 0, pinchY = 0;
canvas.addEventListener('pointerdown', (e) => { pts.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button }); canvas.setPointerCapture(e.pointerId); orbit.goal = null; });
canvas.addEventListener('pointermove', (e) => {
  const p = pts.get(e.pointerId); if (!p) return;
  if (pts.size === 1) {
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    if (p.b === 2 || e.shiftKey) orbit.y = THREE.MathUtils.clamp(orbit.y + dy * 0.004 * orbit.dist / 4, 0.1, 2.3);
    else { orbit.yaw -= dx * 0.01; orbit.pitch = THREE.MathUtils.clamp(orbit.pitch + dy * 0.006, -0.35, 1.2); }
  }
  p.x = e.clientX; p.y = e.clientY;
  if (pts.size === 2) {
    const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y), my = (a.y + b.y) / 2;
    if (pinch) { orbit.dist = THREE.MathUtils.clamp(orbit.dist * pinch / d, 0.6, 9); orbit.y = THREE.MathUtils.clamp(orbit.y + (my - pinchY) * 0.004, 0.1, 2.3); }
    pinch = d; pinchY = my;
  }
});
const lift = (e) => { pts.delete(e.pointerId); if (pts.size < 2) pinch = 0; };
canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('wheel', (e) => { e.preventDefault(); orbit.dist = THREE.MathUtils.clamp(orbit.dist * (1 + Math.sign(e.deltaY) * 0.08), 0.6, 9); }, { passive: false });
const goTo = (yaw, pitch, dist, y) => { orbit.goal = { yaw, pitch, dist, y }; };
const headY = () => (ch ? ch.height() : 1.8) - 0.12;
$('front').onclick = () => goTo(0, 0.08, 4.6, 0.95); $('side').onclick = () => goTo(Math.PI / 2, 0.08, 4.6, 0.95);
$('backv').onclick = () => goTo(Math.PI, 0.08, 4.6, 0.95); $('face').onclick = () => goTo(0.25, 0.05, 1.05, headY());

let ch = null, skeletonHelper = null, last = performance.now(), drawing2d = false;
function resize() {
  if (!renderer) return;
  const w = canvas.clientWidth || 400, h = canvas.clientHeight || 500;
  if (canvas.width !== Math.round(w * renderer.getPixelRatio()) || canvas.height !== Math.round(h * renderer.getPixelRatio())) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!renderer || !ch || drawing2d || view !== '3d') return;
  if (orbit.goal) {
    const g = orbit.goal, k = 1 - Math.exp(-dt * 7);
    let dy = g.yaw - orbit.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    orbit.yaw += dy * k; orbit.pitch += (g.pitch - orbit.pitch) * k; orbit.dist += (g.dist - orbit.dist) * k; orbit.y += (g.y - orbit.y) * k;
    if (Math.abs(dy) < 0.002 && Math.abs(g.dist - orbit.dist) < 0.005) orbit.goal = null;
  }
  ch.update(dt); resize(); placeCamera(); renderer.render(scene, camera);
}

// ---------------------------------------------------------------- the controls
const slider = (label, min, max, step, value, onInput, fmt = (v) => v.toFixed(2)) => {
  const out = el('output', {}, fmt(value)), inp = el('input', { type: 'range', min, max, step, value, 'aria-label': label });
  inp.addEventListener('input', () => { out.textContent = fmt(Number(inp.value)); onInput(Number(inp.value)); });
  return { row: el('div', { class: 'slider' }, el('span', {}, label), inp, out), inp, out, fmt };
};
const sync = [];   // functions that put the description's values back into the controls (after undo, a sample, a file)
function choice(parent, label, list, get, set) {
  const id = 'c-' + label.replace(/\W+/g, '-').toLowerCase(), s = el('select', { id });
  for (const [k, v] of Object.entries(list)) s.append(el('option', { value: k }, v));
  s.addEventListener('change', () => change((d) => set(d, s.value)));
  parent.append(el('div', {}, el('label', { for: id }, label), s)); sync.push(() => { s.value = get(spec); });
}
function colour(parent, label, key, swatches = BOLD) {
  const id = 'k-' + key, inp = el('input', { type: 'color', id });
  inp.addEventListener('input', () => change((d) => { d.colours[key] = inp.value; }, { merge: true }));
  inp.addEventListener('change', () => { change.merging = false; });
  const sw = el('div', { class: 'swatches', hidden: true }, swatches.map((c) => { const b = el('button', { class: 'swatch', type: 'button', title: c, 'aria-label': `${label}: ${c}` }); b.style.background = c; b.onclick = () => change((d) => { d.colours[key] = c; }); return b; }));
  const more = el('button', { type: 'button', class: 'quiet small-btn', title: 'Quick colours' }, '▾');
  more.onclick = () => { sw.hidden = !sw.hidden; };
  parent.append(el('div', {}, el('label', { for: id }, label), el('div', { class: 'colour' }, inp, more)), sw);
  sync.push(() => { inp.value = spec.colours[key]; });
}
function toggle(parent, label, get, set) {
  const inp = el('input', { type: 'checkbox' }); inp.addEventListener('change', () => change((d) => set(d, inp.checked)));
  parent.append(el('div', {}, el('label', {}, ' '), el('label', { class: 'row inline' }, inp, label))); sync.push(() => { inp.checked = get(spec); });
}

let builtFor = null;
function buildControls() {
  sync.length = 0; builtFor = spec.base;
  const painted = PAINTED.has(spec.base), own = OWN_LOOK.has(spec.base);
  const bs = $('base-ctl'); bs.replaceChildren();
  choice(bs, 'Base figure', CHOICES.base, (s) => s.base, (d, v) => { d.base = v; if (!MOTIONS_OF[v].includes(d.motion)) d.motion = 'idle'; });
  // a VRM of one's own: chosen from a file, kept on this device
  const pick = el('input', { type: 'file', id: 'vrm-file', accept: '.vrm,.glb,model/gltf-binary', hidden: true });
  pick.onchange = () => { const f = pick.files[0]; pick.value = ''; if (f) chooseVRM(f); };
  bs.append(el('div', {}, el('label', {}, ' '), el('label', { class: 'button quiet', for: 'vrm-file' }, '⬆ Your own .vrm file…'), pick));
  bs.append(el('p', { class: 'small muted wide' }, painted
    ? 'The mannequin: body, clothes, face and accessories are all made here.'
    : own ? 'Your own VRM (made in VRoid Studio or another tool): it keeps its own face, hair, clothes and expressions. Here: its height, its motions and a pose.'
    : 'A shell: a plain human body with its own face (kept as it is). Here: the body and the accessories; the skin tone too.'));
  if (own) {
    bs.append(el('div', { id: 'vrm-licence', class: 'small wide licence' }, 'Reading the file…'));
    // its face: the file's own expressions, and blinking by itself
    choice(bs, 'Face', CHOICES.expression, (s) => s.face.expression, (d, v) => { d.face.expression = v; });
    toggle(bs, 'Blinks by itself', (s) => s.face.blink, (d, v) => { d.face.blink = v; });
  }
  $('clothes-sec').hidden = own;
  for (const id of ['face-ctl', 'hair-ctl', 'acc-ctl']) $(id).closest('details').hidden = own;
  glbState();
  $('face-sum').textContent = painted ? 'Skin and face' : 'Skin';
  const body = $('body'); body.replaceChildren();
  for (const [k, [lo, hi, , label]] of Object.entries(BODY)) {
    if (own && k !== 'height') continue;            // a VRM: only its height
    const s = slider(label, lo, hi, 0.01, spec.body[k], (v) => change((d) => { d.body[k] = v; }, { merge: true }), (v) => (k === 'height' ? `${((ch?.baseHeight ?? 1.806) * v).toFixed(2)} m` : `${Math.round(v * 100)}%`));
    body.append(s.row); sync.push(() => { s.inp.value = spec.body[k]; s.out.textContent = s.fmt(spec.body[k]); });
  }
  const f = $('face-ctl'); f.replaceChildren();
  colour(f, 'Skin', 'skin', SKINS);
  if (painted) {
  colour(f, 'Eyes', 'eyes'); colour(f, 'Brows', 'brows'); colour(f, 'Lips', 'lips');
  choice(f, 'Mouth', CHOICES.mouth, (s) => s.face.mouth, (d, v) => { d.face.mouth = v; });
  choice(f, 'Nose', CHOICES.nose, (s) => s.face.nose, (d, v) => { d.face.nose = v; });
  choice(f, 'Make-up', CHOICES.makeup, (s) => s.face.makeup, (d, v) => { d.face.makeup = v; });
  const es = slider('Eye size', 0.6, 1.8, 0.01, spec.face.eyeSize, (v) => change((d) => { d.face.eyeSize = v; }, { merge: true }), (v) => `${Math.round(v * 100)}%`);
  f.append(el('div', { class: 'wide' }, es.row)); sync.push(() => { es.inp.value = spec.face.eyeSize; es.out.textContent = es.fmt(spec.face.eyeSize); });
  }
  const h = $('hair-ctl'); h.replaceChildren();
  choice(h, 'Hair', CHOICES.hair, (s) => s.hair, (d, v) => { d.hair = v; }); colour(h, 'Hair colour', 'hair', ['#17120e', '#3a2414', '#7b4a1e', '#b5651d', '#d8a24a', '#ff8a00', '#e8e2d6', '#ffffff', ...BOLD.slice(0, 10)]);
  choice(h, 'Hat', CHOICES.hat, (s) => s.hat, (d, v) => { d.hat = v; }); colour(h, 'Hat colour', 'hat');
  const c = $('clothes-ctl'); c.replaceChildren();
  if (!painted) {
    // a shell: the CC0 outfits, whole or part by part (the hood and the pauldron are the Ranger's only)
    const whole = { none: 'None', 'peasant-1': 'Peasant', 'peasant-2': 'Peasant, second colours', 'ranger-1': 'Ranger', 'ranger-3': 'Ranger, third colours' };
    choice(c, 'Whole outfit', whole, (s) => { const v = Object.values(s.wear).filter((x) => x !== 'none'); return v.length && v.every((x) => x === v[0]) && ['body', 'arms', 'legs', 'feet'].every((k) => s.wear[k] === v[0]) ? v[0] : (v.length ? '' : 'none'); },
      (d, v) => { for (const [k] of WEAR_SLOTS) d.wear[k] = (k === 'hood' || k === 'shoulder') ? (v.startsWith('ranger') ? v : 'none') : v; });
    for (const [slot, words] of WEAR_SLOTS) {
      const list = (slot === 'hood' || slot === 'shoulder') ? { none: 'None', 'ranger-1': 'Ranger', 'ranger-3': 'Ranger, third colours' } : CHOICES.wear;
      choice(c, words, list, (s) => s.wear[slot], (d, v) => { d.wear[slot] = v; });
    }
    c.append(el('p', { class: 'small muted wide' }, 'Outfits: Modular Character Outfits, by Quaternius (CC0). Each part can be worn alone, and parts of different outfits mixed; the body under them is hidden, and they follow the body’s shape.'));
  } else {
  colour(c, 'Top', 'top'); colour(c, 'Top, second colour', 'top2');
  choice(c, 'Top pattern', CHOICES.pattern, (s) => s.top.pattern, (d, v) => { d.top.pattern = v; });
  choice(c, 'Sleeves', CHOICES.sleeves, (s) => s.top.sleeves, (d, v) => { d.top.sleeves = v; });
  choice(c, 'Length', CHOICES.topLength, (s) => s.top.length, (d, v) => { d.top.length = v; });
  toggle(c, 'Belt', (s) => s.top.belt, (d, v) => { d.top.belt = v; }); colour(c, 'Belt colour', 'belt');
  choice(c, 'Below', CHOICES.bottom, (s) => s.bottom.style, (d, v) => { d.bottom.style = v; });
  colour(c, 'Below, colour', 'bottom'); colour(c, 'Below, second colour', 'bottom2');
  choice(c, 'Below, pattern', CHOICES.pattern, (s) => s.bottom.pattern, (d, v) => { d.bottom.pattern = v; });
  choice(c, 'Shoes', CHOICES.shoes, (s) => s.shoes, (d, v) => { d.shoes = v; }); colour(c, 'Shoe colour', 'shoes');
  toggle(c, 'Gloves', (s) => s.gloves, (d, v) => { d.gloves = v; }); colour(c, 'Glove colour', 'gloves');
  }
  const a = $('acc-ctl'); a.replaceChildren();
  choice(a, 'Glasses', CHOICES.glasses, (s) => s.glasses, (d, v) => { d.glasses = v; }); colour(a, 'Frames', 'glasses');
  choice(a, 'At the neck', CHOICES.neckwear, (s) => s.neckwear, (d, v) => { d.neckwear = v; }); colour(a, 'Neck colour', 'neckwear');
  choice(a, 'On the back', CHOICES.back, (s) => s.back, (d, v) => { d.back = v; }); colour(a, 'Back colour', 'back');
  const m = $('motion-ctl'); m.replaceChildren();
  choice(m, 'Motion', Object.fromEntries(MOTIONS_OF[spec.base].map((k) => [k, CHOICES.motion[k]])), (s) => s.motion, (d, v) => { d.motion = v; });
  // a nose for a clown on a shell: an accessory, not the face
  if (!painted) choice($('acc-ctl'), 'Nose', { none: 'None', clown: 'Clown bulb' }, (s) => (s.face.nose === 'clown' ? 'clown' : 'none'), (d, v) => { d.face.nose = v; });
  const sm = $('sp-motion'), was = sm.value; sm.replaceChildren(...MOTIONS_OF[spec.base].filter((k) => k !== 'tpose').map((k) => el('option', { value: k }, CHOICES.motion[k])));
  sm.value = MOTIONS_OF[spec.base].includes(was) ? was : 'walk';
  buildPose();
  $('name').value = spec.name; syncControls();
}
function syncControls() { for (const f of sync) f(); $('name').value = spec.name; markSample(); showPose(); }
$('name').addEventListener('input', () => change((d) => { d.name = $('name').value || 'New character'; }, { merge: true }));
$('body-reset').onclick = () => change((d) => { for (const k of Object.keys(BODY)) d.body[k] = BODY[k][2]; });

// the pose: one bone at a time, three turns in degrees
let poseSliders = [];
function buildPose() {
  const sel = $('pose-bone'); sel.replaceChildren();
  for (const [g, list] of Object.entries(POSE_BONES)) sel.append(el('optgroup', { label: g }, list.map((b) => el('option', { value: b }, b.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/(\d)/, ' $1')))));
  sel.value = 'LeftArm';
  const box = $('pose-sliders'); box.replaceChildren();
  poseSliders = ['Forward and back (x)', 'Twist (y)', 'Side to side (z)'].map((label, i) => {
    const s = slider(label, -180, 180, 1, 0, (v) => change((d) => { const r = d.pose[sel.value] || [0, 0, 0]; r[i] = v; d.pose[sel.value] = r; }, { merge: true }), (v) => `${Math.round(v)}°`);
    box.append(s.row); return s;
  });
  sel.onchange = showPose;
}
function showPose() { const r = spec.pose[$('pose-bone').value] || [0, 0, 0]; poseSliders.forEach((s, i) => { s.inp.value = r[i]; s.out.textContent = s.fmt(r[i]); }); }
$('pose-clear-bone').onclick = () => change((d) => { delete d.pose[$('pose-bone').value]; });
$('pose-clear').onclick = () => change((d) => { d.pose = {}; });
$('freeze').onclick = () => { if (!ch) return; ch.setPaused(!ch.paused); $('freeze').textContent = ch.paused ? '▶ Run the motion' : '⏸ Freeze the motion'; };
$('toon').onchange = () => { ch?.setStyle($('toon').checked ? 'toon' : 'standard'); if (view !== '3d') draw2d(); };
$('bones').onchange = () => {
  if ($('bones').checked && ch) { skeletonHelper = new THREE.SkeletonHelper(ch.root); skeletonHelper.material.depthTest = false; skeletonHelper.material.linewidth = 2; scene.add(skeletonHelper); }
  else if (skeletonHelper) { scene.remove(skeletonHelper); skeletonHelper.dispose?.(); skeletonHelper = null; }
};

// ---------------------------------------------------------------- the samples (with pictures of themselves) and "Surprise me"
function markSample() { for (const b of document.querySelectorAll('.sample')) b.classList.toggle('on', same(SAMPLES.find((s) => s.id === b.dataset.id).spec, spec)); }
function buildSamples(pics = {}) {
  $('samples').replaceChildren(...SAMPLES.map((s) => {
    const b = el('button', { class: 'sample', type: 'button', 'data-id': s.id, title: `Start from ${s.label}` }, pics[s.id] ? el('img', { src: pics[s.id], alt: '' }) : null, s.label);
    b.onclick = () => change((d) => { Object.assign(d, structuredClone(s.spec)); }); return b;
  }));
  markSample();
}
$('surprise').onclick = () => change((d) => { const b = d.base; Object.assign(d, random((Date.now() ^ (Math.random() * 1e9)) >>> 0)); d.base = b; if (!MOTIONS_OF[b].includes(d.motion)) d.motion = 'idle'; });

// ---------------------------------------------------------------- pictures: a second renderer for thumbnails, the sheet and the sprites
let shot = null;
function shooter(asset) {
  const c = document.createElement('canvas'), r = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.toneMapping = THREE.NeutralToneMapping; r.outputColorSpace = THREE.SRGBColorSpace; r.setClearColor(0x000000, 0);
  const sc = new THREE.Scene(); lights(sc);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 20), pcam = new THREE.PerspectiveCamera(30, 0.8, 0.1, 20);
  let fig = makeCharacter(asset, spec); sc.add(fig.root);
  /** Renders the figure (already posed) from a yaw, framed to its height, into a w × h picture; returns the canvas. */
  function picture(w, h, yaw, { persp = false, pad = 0.06, top = null } = {}) {
    r.setSize(w, h, false);
    const H = fig.height(), extra = top ?? 0.12, span = (H + extra) * (1 + pad * 2) / 2, cy = (H + extra) / 2 - 0.02;
    let cm;
    if (persp) { cm = pcam; cm.aspect = w / h; cm.updateProjectionMatrix(); const d = span / Math.tan((cm.fov * Math.PI / 180) / 2) * 1.02; cm.position.set(Math.sin(yaw) * d, cy + 0.15, Math.cos(yaw) * d); cm.lookAt(0, cy, 0); }
    else { cm = cam; const a = w / h; Object.assign(cm, { left: -span * a, right: span * a, top: span, bottom: -span }); cm.updateProjectionMatrix(); cm.position.set(Math.sin(yaw) * 8, cy, Math.cos(yaw) * 8); cm.lookAt(0, cy, 0); }
    r.render(sc, cm); return c;
  }
  return { r, picture, get fig() { return fig; },
    /** The figure on another base (loaded once). */
    async onBase(name, force = false) { if (fig.base === name && !force) { await fig.dressed; return fig; } const a = await loadBase(name); if (fig.base !== name || force) { fig.dispose(); fig = makeCharacter(a, spec); sc.add(fig.root); } await fig.dressed; return fig; } };
}
/** The game look: the site draws every game picture more saturated and with more contrast (kit/ccng.css); pictures made here match it. */
function boldCopy(src, ctx, x, y, w, h) { ctx.save(); ctx.filter = 'saturate(1.6) contrast(1.1)'; ctx.drawImage(src, x, y, w, h); ctx.restore(); }
async function thumbnails() {
  const pics = {};
  for (const s of SAMPLES) {
    await shot.onBase(s.spec.base);
    shot.fig.apply({ ...s.spec, motion: 'idle' }); shot.fig.setMotion('idle'); shot.fig.seek(0.4); shot.fig.update(0);
    await shot.fig.dressed;                       // a sample's outfit, worn before its picture
    const c = shot.picture(144, 180, 0.35, { persp: true }), o = document.createElement('canvas'); o.width = 144; o.height = 180;
    boldCopy(c, o.getContext('2d'), 0, 0, 144, 180); pics[s.id] = o.toDataURL('image/png');
    await new Promise((ok) => setTimeout(ok, 0));
  }
  return pics;
}

// the 2D views: the sheet (front, side and back, in the T-pose with the pose's own turns) and the sprite sheet of a motion
let lastSprites = null;
function setView(v) {
  view = v;
  for (const t of document.querySelectorAll('.tab')) { const on = t.dataset.view === v; t.classList.toggle('on', on); t.setAttribute('aria-selected', String(on)); }
  $('view2d').hidden = v === '3d'; canvas.hidden = v !== '3d'; $('bar3d').hidden = v !== '3d'; $('bar2d').hidden = v === '3d';
  $('sprite-opts').hidden = v !== 'sprites'; $('json2d-wrap').hidden = v !== 'sprites'; $('view2d').classList.toggle('sprites', v === 'sprites');
  if (v !== '3d') draw2d();
}
for (const t of document.querySelectorAll('.tab')) t.onclick = () => setView(t.dataset.view);
async function draw2d() {
  if (!shot) return;
  await shot.onBase(spec.base);
  drawing2d = true; globalThis.__ccngRunning = (globalThis.__ccngRunning || 0) + 1;
  try {
    shot.fig.setStyle($('toon').checked ? 'toon' : 'standard');
    const img = view === 'sheet' ? sheet() : sprites(); $('img2d').src = img.toDataURL('image/png');
  } finally { drawing2d = false; globalThis.__ccngRunning = Math.max(0, globalThis.__ccngRunning - 1); }
}
function sheet() {
  const s = { ...spec, motion: 'tpose' }; shot.fig.apply(s); shot.fig.setMotion('tpose'); shot.fig.update(0);
  const H = 760, tall = shot.fig.height(), top = 0.18, span = (tall + top) * 1.12, px = H / span, ground = 70 + H - (span - (tall + top)) / 2 * px;
  // each panel as wide as the figure's arms reach in the T-pose (the shells reach further than the mannequin)
  shot.fig.root.updateMatrixWorld(true);
  const reach = Math.abs(shot.fig.bones.LeftHand.getWorldPosition(new THREE.Vector3()).x) + 0.16;
  const W = Math.max(560, Math.ceil(2 * reach * px) + 24), out = document.createElement('canvas'); out.width = W * 3; out.height = H + 150;
  const g = out.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, out.width, out.height);
  // the height lines, every 25 cm, behind the figures
  g.strokeStyle = '#e3d6c6'; g.lineWidth = 1; g.fillStyle = '#5b6573'; g.font = '600 18px system-ui, sans-serif';
  for (let m = 0; m <= tall + 0.2; m += 0.25) { const y = ground - m * px * 1.0; g.beginPath(); g.moveTo(0, y); g.lineTo(out.width, y); g.stroke(); g.fillText(`${(m * 100).toFixed(0)} cm`, 8, y - 4); }
  [['Front', 0], ['Side', Math.PI / 2], ['Back', Math.PI]].forEach(([label, yaw], i) => {
    const c = shot.picture(W, H, yaw, { top, pad: 0.06 }); boldCopy(c, g, i * W, 70, W, H);
    g.fillStyle = '#17202b'; g.font = '700 26px system-ui, sans-serif'; g.fillText(label, i * W + 24, 52);
  });
  g.strokeStyle = '#ff2e7a'; g.lineWidth = 3; const ty = ground - tall * px; g.setLineDash([10, 8]); g.beginPath(); g.moveTo(0, ty); g.lineTo(out.width, ty); g.stroke(); g.setLineDash([]);
  g.fillStyle = '#17202b'; g.font = '700 30px system-ui, sans-serif'; g.fillText(`${spec.name} · ${(tall * 100).toFixed(0)} cm`, 24, H + 118);
  g.font = '400 18px system-ui, sans-serif'; g.fillStyle = '#5b6573'; g.fillText('CCN Casual Games · Humanoid Laboratory · © Computational Classnotes · CC BY-NC-SA 4.0', 24, H + 144);
  return out;
}
function sprites() {
  const motion = $('sp-motion').value, n = Number($('sp-frames').value), size = Number($('sp-size').value);
  const yaw = { side: Math.PI / 2, front: 0, threequarter: Math.PI / 4 }[$('sp-view').value];
  shot.fig.apply({ ...spec, motion }); shot.fig.setMotion(motion, 0); shot.fig.setPaused(true);
  const len = shot.fig.clipLength() || 1, cols = Math.min(n, 4), rows = Math.ceil(n / cols);
  const out = document.createElement('canvas'); out.width = cols * size; out.height = rows * size; const g = out.getContext('2d');
  for (let i = 0; i < n; i++) { shot.fig.seek((i / n) * len); shot.fig.update(0); const c = shot.picture(size, size, yaw, { top: 0.14, pad: 0.04 }); boldCopy(c, g, (i % cols) * size, Math.floor(i / cols) * size, size, size); }
  shot.fig.setPaused(false);
  lastSprites = { format: 'ccn-sprites', version: 1, character: spec.name, motion, view: $('sp-view').value, frames: n, columns: cols, rows,
    frameWidth: size, frameHeight: size, seconds: Math.round(len * 1000) / 1000, fps: Math.round((n / len) * 100) / 100, image: fileName('png', `-${motion}`), spec };
  return out;
}
$('make2d').onclick = draw2d;
for (const id of ['sp-motion', 'sp-frames', 'sp-view', 'sp-size']) $(id).onchange = draw2d;


// ---------------------------------------------------------------- keeping, files and links
const fileName = (ext, extra = '') => `${(spec.name || 'character').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').toLowerCase() || 'character'}${extra}.${ext}`;
function download(name, blob) { const a = el('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }
$('png2d').onclick = () => { $('img2d').src && fetch($('img2d').src).then((r) => r.blob()).then((b) => download(view === 'sheet' ? fileName('png', '-sheet') : lastSprites.image, b)); };
$('json2d').onclick = () => { if (lastSprites) download(fileName('json', `-${lastSprites.motion}`), new Blob([JSON.stringify(lastSprites, null, 2) + '\n'], { type: 'application/json' })); };
$('export').onclick = () => download(fileName('ccnchar.json'), new Blob([toText(spec)], { type: 'application/json' }));
$('import').onchange = async () => {
  const f = $('import').files[0]; $('import').value = ''; if (!f) return;
  if (f.size > 200000) return say('That file is too large to be a character.');
  const r = fromText(await f.text()); if (!r.ok) return say(r.error);
  change((d) => { Object.assign(d, r.spec); }); say(`Opened “${r.spec.name}”.`);
};
$('link').onclick = async () => {
  const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(spec)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const url = location.href.split('#')[0] + '#c=' + b64;
  try { await navigator.clipboard.writeText(url); say('The link is copied.'); } catch { history.replaceState(null, '', '#c=' + b64); say('The link is in the address bar.'); }
};
$('glb').onclick = async () => {
  if (!ch?.exportable) return say('Only a character on a shell can be taken as a 3D figure.');
  $('glb').disabled = true; say('Making the 3D figure…');
  try { const buf = await ch.exportGLB(); download(fileName('glb'), new Blob([buf], { type: 'model/gltf-binary' })); say(`The 3D figure is made (${(buf.byteLength / 1048576).toFixed(1)} MB).`); }
  catch (e) { say('The 3D figure could not be made: ' + (e?.message || e)); }
  finally { $('glb').disabled = false; }
};
function glbState() {
  const ok = !PAINTED.has(spec.base) && !OWN_LOOK.has(spec.base); $('glb').disabled = !ok;
  $('glb-note').textContent = ok ? 'CC0 base: yours to use anywhere.' : OWN_LOOK.has(spec.base) ? 'A VRM keeps its own file.' : 'Not for the mannequin: its figure may not be given out.';
  $('play-as').disabled = PAINTED.has(spec.base);
}
/** A .vrm chosen: checked, kept on this device, and put on as the base. */
async function chooseVRM(f) {
  if (f.size > 120 * 1048576) return say('That file is larger than 120 MB.');
  const bytes = await f.arrayBuffer();
  if (new TextDecoder().decode(new Uint8Array(bytes, 0, 4)) !== 'glTF') return say('That is not a VRM file.');
  const kept = await keepVRMFile(bytes, f.name);
  say(kept ? `“${f.name}” is kept on this device.` : `“${f.name}” is open for this visit (this browser keeps no files).`);
  if (spec.base === 'vrm') { useBase('vrm', { fresh: true }); buildControls(); }
  else change((d) => { d.base = 'vrm'; if (!MOTIONS_OF.vrm.includes(d.motion)) d.motion = 'idle'; });
}
function showLicence() {
  const box = $('vrm-licence'); if (!box || !ch?.licence) return;
  const L = ch.licence;
  box.replaceChildren(el('strong', {}, `${L.name}`), ` · by ${L.author} · ${L.version}`, ...L.lines.map((l) => el('div', {}, l)),
    ...(L.url ? [el('div', {}, 'Its terms: ', el('a', { href: L.url, target: '_blank', rel: 'noopener noreferrer' }, L.url))] : []),
    el('div', { class: 'muted' }, L.everyone ? 'Its author lets anyone use it as an avatar.' : 'Use it only as its author allows (yours, if you made it).'));
}
async function showPlayAs() {
  const p = await getPlayer();
  $('play-note').textContent = p ? `In the games now: “${p.name}” (${p.kind === 'vrm' ? 'VRM' : '3D figure'}).` : 'No character in the games yet: they use their own.';
  $('play-forget').disabled = !p;
}
$('play-as').onclick = async () => {
  if (!ch || PAINTED.has(spec.base)) return say('The mannequin cannot go into the games as yours: choose a shell or your own VRM.');
  $('play-as').disabled = true; say('Getting the character ready for the games…');
  try {
    let rec;
    if (OWN_LOOK.has(spec.base)) {
      // the games get a lighter copy: pictures at most 512 pixels (the figure is drawn small there, and a phone could not hold more)
      const a = await loadBase('vrm'); say('Making a lighter copy for the games (and for phones)…');
      const { shrinkVRM } = await import('../kit/character-vrm.js'), light = await shrinkVRM(a.original || a.bytes, 512);
      rec = { kind: 'vrm', bytes: light.bytes, name: spec.name !== 'New character' ? spec.name : (ch.licence?.name || 'My VRM'), height: spec.body.height,
        shrunk: light.shrunk, before: light.before, after: light.after };
    }
    else rec = { kind: 'glb', bytes: await ch.exportGLB(), name: spec.name, height: 1 };
    const ok = await keepPlayer(rec);
    const mb = (n) => (n / 1048576).toFixed(1) + ' MB', lighter = rec.shrunk ? ` A lighter copy went (${rec.shrunk} pictures made smaller: ${mb(rec.before)} → ${mb(rec.after)}); your file is unchanged.` : '';
    say((ok ? `“${rec.name}” is your character in the games now (Clown Run).` : `“${rec.name}” is yours in the games for this visit (this browser keeps no files).`) + lighter);
  } catch (e) { say('It could not be made ready: ' + (e?.message || e)); }
  finally { $('play-as').disabled = false; showPlayAs(); }
};
$('play-forget').onclick = async () => { await forgetPlayer(); say('The games use their own characters again.'); showPlayAs(); };
function kept() { return store.get(STORE, []).map(normalise); }
function showLibrary() {
  const list = kept();
  $('library').replaceChildren(list.length ? el('p', { class: 'small muted' }, `${list.length} kept on this device:`) : el('p', { class: 'small muted' }, 'None kept on this device yet.'),
    ...list.map((s, i) => el('div', { class: 'lib' }, el('span', {}, s.name),
      el('button', { class: 'quiet small-btn', type: 'button', onclick: () => change((d) => { Object.assign(d, s); }) }, 'Open'),
      el('button', { class: 'quiet small-btn', type: 'button', onclick: () => { const l = kept(); if (confirmForget(l[i].name)) { l.splice(i, 1); store.set(STORE, l); showLibrary(); } } }, 'Remove'))));
}
function confirmForget(name) { return globalThis.confirm ? globalThis.confirm(`Remove “${name}” from this device? A file you have saved is not touched.`) : false; }
$('save').onclick = () => {
  const l = kept(), at = l.findIndex((s) => s.name === spec.name);
  if (at >= 0) l[at] = spec; else { if (l.length >= MAX_KEPT) return say(`At most ${MAX_KEPT} are kept; remove one first.`); l.push(spec); }
  say(store.set(STORE, l) ? `“${spec.name}” is kept on this device.` : 'This browser would not keep it (storage is off or full).'); showLibrary();
};

/** Puts the character on another base (the shell, female or male, or the mannequin), loading it once. */
let baseLoading = null;
function useBase(name, { fresh = false } = {}) {
  const want = name; say('Loading the figure…');
  baseLoading = loadBase(want).then(async (asset) => {
    if (spec.base !== want) return;                 // changed again meanwhile
    const had = !!skeletonHelper; if (had) $('bones').click();
    ch?.dispose(); ch = makeCharacter(asset, spec, { style: $('toon').checked ? 'toon' : 'standard' }); scene.add(ch.root);
    await ch.dressed;                                // a VRM is read here
    if (had) $('bones').click();
    if (fresh && shot && shot.fig.base === 'vrm') await shot.onBase('vrm', true);   // the 2D pictures' figure, from the new file
    $('height').textContent = `${ch.height().toFixed(2)} m tall`; say(''); syncControls(); showLicence();
    if (view !== '3d') draw2d();
  }).catch((e) => {
    say('The figure could not be loaded: ' + (e?.message || e));
    if (want === 'vrm') change((d) => { d.base = 'shell-female'; });   // no VRM, or not a readable one: back to a shell
  });
  return baseLoading;
}

// ---------------------------------------------------------------- start
footer(); offlineReady('../');
buildControls(); buildSamples(); showLibrary(); setView('3d'); showPlayAs();
$('undo').disabled = true; $('redo').disabled = true;
if (renderer) {
  say('Loading the figure…');
  loadBase(spec.base).catch(() => { spec = normalise({ ...spec, base: 'shell-female' }); buildControls(); return loadBase(spec.base); }).then(async (asset) => {
    ch = makeCharacter(asset, spec); scene.add(ch.root); await ch.dressed; changed(); say(''); showLicence();
    requestAnimationFrame(frame);
    shot = shooter(asset); buildSamples(await thumbnails()); await shot.onBase(spec.base); shot.fig.apply(spec);
    globalThis.__studioReady = true;
  }).catch((e) => { say('The figure could not be loaded: ' + (e?.message || e)); });
}
globalThis.__studio = { get spec() { return spec; }, change, setView, get ch() { return ch; }, orbit, goTo, get ready() { return baseLoading; } };
