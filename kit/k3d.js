// CCN Casual Games Kit · the shared 3D parts: the stage (renderer, scene, camera, lights), the CCN palette, the fixed tick clock,
// holding to act (touch, mouse, keys), and visual-only bursts of pieces.
// The rules of every 3D game run in whole-number ticks, apart from the drawing: the clock steps the rules at a fixed rate and draws
// between ticks, so the CCN Cloud's replay of the moves gives exactly what the player saw. Nothing drawn here decides anything.
// three.js r186 (kit/three/README.md). © Computational Classnotes · CC BY-NC-SA 4.0
import * as THREE from './three/three.module.min.js';
export { THREE };

/** CCN colours, as numbers for three.js. `pieces` are six bold colours told apart by sight, also with colour-blindness
 *  (orange, teal, violet, yellow, blue, pink: the same families as before, at full strength, 29 November 2026). */
export const PALETTE = {
  ink: 0x17202b, orange: 0xfa8f2b, paper: 0xfffaf4, soft: 0xf1e9df, bad: 0xff0000,
  pieces: [0xff7a00, 0x00b8a3, 0x7a2cff, 0xffc400, 0x1f6bff, 0xff2e7a],
};

/**
 * The stage on a canvas: a WebGL renderer, a scene with sky colour and soft lights, a perspective camera, and resizing.
 * @param {HTMLCanvasElement} canvas
 * @param {{fov?:number, background?:number, aspect?:number}} [o]  aspect: width over height the canvas keeps (default 3/4)
 * @returns {{renderer, scene, camera, render():void, resize():void, ok:boolean}}  ok is false when the device has no WebGL
 */
export function stage(canvas, { fov = 45, background = PALETTE.paper, aspect = 3 / 4 } = {}) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' }); }
  catch { return { ok: false, render() {}, resize() {} }; }
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  // bold colours: light that shapes things (a strong sun, a dimmer sky light) rather than flat light that whitens them, and the
  // Khronos neutral tone mapping, which keeps hues and their strength where bright light would otherwise wash them out
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(background);
  scene.fog = new THREE.Fog(background, 14, 40);
  const camera = new THREE.PerspectiveCamera(fov, aspect, 0.1, 200);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7a66, 1.0));
  const sun = new THREE.DirectionalLight(0xffffff, 2.6); sun.position.set(4, 10, 6); scene.add(sun);
  const resize = () => {
    // in full-screen play (kit/playmode.js) the canvas takes the height the screen gives it; otherwise it keeps its aspect
    const full = document.documentElement.classList.contains('ccng-play');
    const w = Math.max(200, Math.round(canvas.clientWidth || 360)), h = full ? Math.max(200, Math.round(canvas.clientHeight || w / aspect)) : Math.round(w / aspect);
    const pr = renderer.getPixelRatio();
    if (canvas.width !== Math.round(w * pr) || canvas.height !== Math.round(h * pr)) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  };
  resize(); addEventListener('resize', resize);
  return { ok: true, renderer, scene, camera, resize, render: () => renderer.render(scene, camera) };
}

/**
 * The fixed tick clock. onTick() runs `tps` times a second of play, however fast the device draws; onDraw(alpha) runs once a frame,
 * alpha (0 to 1) being how far play is between the last tick and the next, for smooth drawing. A slow frame catches up at most 8 ticks.
 */
export class TickClock {
  constructor(tps, onTick, onDraw) { this.ms = 1000 / tps; this.onTick = onTick; this.onDraw = onDraw; this.running = false; this.acc = 0; this.last = 0; this.raf = 0; }
  start() {
    if (this.running) return; this.running = true; this.acc = 0; this.last = performance.now();
    globalThis.__ccngRunning = (globalThis.__ccngRunning || 0) + 1;   // work in progress, for the Update button (kit/update.js)
    try { dispatchEvent(new Event('ccng-run')); } catch { /* not in a page */ }   // a game starts: full screen on a phone (kit/playmode.js)
    const frame = () => {
      if (!this.running) return;
      const now = performance.now();               // the same clock as start(), whatever time the frame is stamped with
      this.acc += Math.min(now - this.last, this.ms * 8); this.last = now;
      while (this.acc >= this.ms && this.running) { this.acc -= this.ms; this.onTick(); }
      this.onDraw(this.running ? this.acc / this.ms : 0);
      if (this.running) this.raf = requestAnimationFrame(frame);
    };
    this.raf = requestAnimationFrame(frame);
  }
  stop() { if (this.running) globalThis.__ccngRunning = Math.max(0, (globalThis.__ccngRunning || 1) - 1); this.running = false; cancelAnimationFrame(this.raf); }
}

/**
 * Holding to act: touching or pressing on `target`, or holding one of `keys`. `held()` says whether it is held now; `taps()` gives
 * how many presses began since it was last asked (so a quick tap between ticks is not lost).
 */
export function holdInput(target, keys = [' ', 'Enter']) {
  let down = 0, pressed = 0; const keysDown = new Set();
  target.addEventListener('pointerdown', (e) => { down++; pressed++; try { target.setPointerCapture(e.pointerId); } catch {} e.preventDefault(); });
  const up = () => { down = Math.max(0, down - 1); };
  target.addEventListener('pointerup', up); target.addEventListener('pointercancel', up);
  addEventListener('keydown', (e) => {
    if (!keys.includes(e.key) || (e.target.closest && e.target.closest('input, select, dialog, button, a'))) return;
    if (!keysDown.has(e.key)) pressed++; keysDown.add(e.key); e.preventDefault();
  });
  addEventListener('keyup', (e) => keysDown.delete(e.key));
  addEventListener('blur', () => { down = 0; keysDown.clear(); });
  return { held: () => down > 0 || keysDown.size > 0, taps: () => { const n = pressed; pressed = 0; return n; }, clear: () => { pressed = 0; } };
}

/** Bursts of small pieces that fly and fall, for show only (Math.random is fine here: nothing is decided by them). */
export function bursts(scene) {
  const geo = new THREE.BoxGeometry(0.18, 0.12, 0.18), live = [];
  return {
    burst(pos, colour, n = 10, speed = 3) {
      const mat = new THREE.MeshStandardMaterial({ color: colour, roughness: 0.6 });
      for (let i = 0; i < n; i++) {
        const m = new THREE.Mesh(geo, mat); m.position.copy(pos);
        const a = Math.random() * Math.PI * 2;
        m.userData = { v: new THREE.Vector3(Math.sin(a) * speed * (0.5 + Math.random()), 1.5 + Math.random() * 2.5, Math.cos(a) * speed * (0.5 + Math.random())), life: 1.1 };
        scene.add(m); live.push(m);
      }
    },
    update(dt) {
      for (let i = live.length - 1; i >= 0; i--) {
        const m = live[i], u = m.userData; u.life -= dt; u.v.y -= 9.8 * dt;
        m.position.addScaledVector(u.v, dt); m.rotation.x += 6 * dt; m.rotation.z += 4 * dt;
        if (u.life <= 0) { scene.remove(m); live.splice(i, 1); }
      }
    },
    clear() { live.splice(0).forEach((m) => scene.remove(m)); },
  };
}

/** A whole-number angle (FULL to a turn) in radians. */
export const toRadians = (a, full = 36000) => (a / full) * 2 * Math.PI;
