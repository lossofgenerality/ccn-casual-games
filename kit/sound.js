// CCN Casual Games Kit · sound: every sound is made here, in code, with the browser's Web Audio; there are no sound files.
// Sounds start only after the player's first touch or key (browsers require it), and a "♪ Sound" switch on each game turns them
// off and on, remembered on the device. Sounds are for the player only: they decide nothing, and the CCN Cloud never hears them.
// © Computational Classnotes · CC BY-NC-SA 4.0
const KEY = 'ccng.sound';
let ctx = null, master = null, noiseBuf = null;
let on = true;
try { on = localStorage.getItem(KEY) !== 'off'; } catch { /* storage forbidden: sound stays on for the visit */ }
const last = new Map();

function audio() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  try { ctx = new AC(); } catch { return null; }
  master = ctx.createGain(); master.gain.value = 0.55; master.connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return ctx;
}
/** Browsers start audio only from a touch or a key: the first one unlocks it. */
function unlock() { const c = audio(); if (c && c.state === 'suspended') c.resume().catch(() => {}); }
addEventListener('pointerdown', unlock, { capture: true }); addEventListener('keydown', unlock, { capture: true });

// ---------- the building blocks ----------
function env(g, t, a, peak, decay) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + decay); }
function tone(type, f0, f1, dur, vol, t = 0, a = 0.004) {
  const c = ctx, now = c.currentTime + t, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, now); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), now + dur);
  env(g, now, a, vol, dur); o.connect(g).connect(master); o.start(now); o.stop(now + a + dur + 0.05);
}
function noise(filter, f0, f1, q, dur, vol, t = 0, a = 0.002) {
  const c = ctx, now = c.currentTime + t, n = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
  n.buffer = noiseBuf; fl.type = filter; fl.Q.value = q; fl.frequency.setValueAtTime(f0, now); if (f1 !== f0) fl.frequency.exponentialRampToValueAtTime(Math.max(30, f1), now + dur);
  env(g, now, a, vol, dur); n.connect(fl).connect(g).connect(master); n.start(now, Math.random() * 0.5); n.stop(now + a + dur + 0.05);
}
const NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760];   // a pentatonic climb, from C5

// ---------- the sounds ----------
const SOUNDS = {
  /** A solid knock; k (0 to 1) is how hard. */
  hit: (k = 0.6) => { tone('sine', 180 + 120 * k, 70, 0.12, 0.5 * k + 0.15); noise('lowpass', 1800, 300, 1, 0.06, 0.25 * k + 0.05); },
  /** A brittle break, glass-and-wood; k is how big. */
  break: (k = 0.6) => { noise('bandpass', 2600, 700, 1.2, 0.22 + 0.1 * k, 0.35 + 0.25 * k); tone('triangle', 520, 140, 0.14, 0.18 + 0.1 * k); noise('highpass', 5000, 3000, 0.7, 0.08, 0.12, 0.03); },
  /** A soft rubber bounce. */
  bounce: (k = 0.5) => tone('sine', 320 + 160 * k, 160, 0.1, 0.25 + 0.2 * k),
  /** A small tick, for light touches and walls. */
  tick: (k = 0.5) => { tone('square', 1400 + 600 * k, 900, 0.025, 0.06 + 0.06 * k); },
  /** A bubble pop, rising. */
  pop: (k = 0.5) => tone('sine', 300 + 300 * k, 900 + 600 * k, 0.09, 0.3),
  /** A bright chime; step climbs the scale (a streak). */
  chime: (step = 0) => { const f = NOTES[Math.min(NOTES.length - 1, step)]; tone('sine', f, f, 0.35, 0.3); tone('sine', f * 2, f * 2, 0.25, 0.12, 0.01); tone('triangle', f * 3, f * 3, 0.12, 0.05, 0.02); },
  /** A rush of air through a gap. */
  whoosh: (k = 0.5) => noise('bandpass', 400 + 400 * k, 2400, 0.9, 0.28, 0.25 + 0.15 * k, 0, 0.05),
  /** The cannon's shot: a low thump and a crack. */
  fire: () => { tone('sine', 140, 45, 0.18, 0.6); noise('lowpass', 3000, 400, 0.8, 0.07, 0.35); },
  /** A heavy crash: a boom under a burst of debris. */
  crash: () => { tone('sine', 110, 32, 0.6, 0.8); noise('lowpass', 2400, 120, 0.7, 0.7, 0.6); noise('bandpass', 3000, 900, 1.5, 0.25, 0.25, 0.05); },
  /** Falling away: a whistle down. */
  fall: () => { tone('sine', 900, 140, 0.6, 0.25); noise('lowpass', 900, 200, 1, 0.4, 0.12, 0.25); },
  /** A short run of good luck: up the scale. */
  win: () => { [0, 2, 4, 5].forEach((n, i) => { const f = NOTES[n]; tone('triangle', f, f, 0.22, 0.25, i * 0.11); tone('sine', f * 2, f * 2, 0.18, 0.08, i * 0.11 + 0.01); }); },
  /** The end of a game: down, gently. */
  lose: () => { [4, 2, 0].forEach((n, i) => tone('triangle', NOTES[n] / 2, NOTES[n] / 2.1, 0.28, 0.22, i * 0.16)); },
  /** A gurgle down a drain: a quick rising bubble, a little different each time. */
  gurgle: (k = 0.5) => { const f = 180 + 160 * Math.random(); tone('sine', f, f * 2.4, 0.07, 0.18 + 0.15 * k); tone('sine', f * 1.5, f * 3, 0.05, 0.08, 0.04); },
  /** A drip. */
  drip: (k = 0.5) => tone('sine', 1300 + 500 * Math.random(), 500, 0.06, 0.12 + 0.1 * k),
  /** A swish for a launch or a serve. */
  swish: () => noise('highpass', 1200, 4000, 0.7, 0.12, 0.18, 0, 0.02),
};

/** Plays a named sound (see SOUNDS) with an optional strength or step; the same sound is not repeated within 35 ms. */
export function play(name, arg) {
  if (!on || !SOUNDS[name]) return;
  const c = audio(); if (!c || c.state !== 'running') return;
  const now = performance.now(); if (now - (last.get(name) || 0) < 35) return; last.set(name, now);
  try { SOUNDS[name](arg); } catch { /* a device without some audio feature: stay silent */ }
}

/** A continuous sound (a rolling marble 'roll', 'wind', running water 'water') whose loudness follows a level from 0 to 1. */
export function loop(kind = 'roll') {
  let src = null, fl = null, g = null;
  return {
    set(level) {
      if (!on || !audio() || ctx.state !== 'running') { if (g) g.gain.setTargetAtTime(0, ctx.currentTime, 0.05); return; }
      if (!src) {
        src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true; fl = ctx.createBiquadFilter(); g = ctx.createGain(); g.gain.value = 0;
        fl.type = kind === 'roll' ? 'lowpass' : 'bandpass'; fl.frequency.value = kind === 'roll' ? 260 : 700; fl.Q.value = kind === 'wind' ? 0.6 : kind === 'water' ? 2.5 : 1.2;
        src.connect(fl).connect(g).connect(master); src.start();
      }
      const v = Math.max(0, Math.min(1, level));
      const K = { roll: [0.35, 160, 380], wind: [0.08, 500, 900], water: [0.3, 450, 900] }[kind] || [0.2, 400, 600];
      g.gain.setTargetAtTime(K[0] * v, ctx.currentTime, 0.06);
      fl.frequency.setTargetAtTime(K[1] + K[2] * v * (kind === 'water' ? 0.7 + 0.6 * Math.random() : 1), ctx.currentTime, kind === 'water' ? 0.03 : 0.08);
    },
    stop() { if (g) g.gain.setTargetAtTime(0, ctx.currentTime, 0.05); },
  };
}

/**
 * An engine: a tone, not a hiss. Two detuned sawtooth voices an octave apart through a soft low-pass, their pitch following the
 * revs. set(revs, load): revs 0 (idle) to 1 (the top of the gear), load 0 (coasting) to 1 (full throttle), which opens the filter
 * and adds a little volume. Quiet by design; stop() fades it out.
 */
export function engineSound() {
  let a = null, b = null, fl = null, g = null;
  return {
    set(revs, load = 0.5) {
      if (!on || !audio() || ctx.state !== 'running') { if (g) g.gain.setTargetAtTime(0, ctx.currentTime, 0.05); return; }
      if (!a) {
        a = ctx.createOscillator(); b = ctx.createOscillator(); fl = ctx.createBiquadFilter(); g = ctx.createGain();
        a.type = 'sawtooth'; b.type = 'sawtooth'; b.detune.value = 7; fl.type = 'lowpass'; fl.Q.value = 0.7; g.gain.value = 0;
        a.connect(fl); b.connect(fl); fl.connect(g).connect(master); a.start(); b.start();
      }
      const r = Math.max(0, Math.min(1, revs)), l = Math.max(0, Math.min(1, load)), t = ctx.currentTime, f = 38 + 120 * r;
      a.frequency.setTargetAtTime(f, t, 0.08); b.frequency.setTargetAtTime(f * 0.5, t, 0.08);
      fl.frequency.setTargetAtTime(220 + 900 * r * (0.5 + 0.5 * l), t, 0.1);
      g.gain.setTargetAtTime(0.035 + 0.05 * l + 0.03 * r, t, 0.12);
    },
    stop() { if (g) g.gain.setTargetAtTime(0, ctx.currentTime, 0.06); },
  };
}

export const soundOn = () => on;

let recordDest = null;
/**
 * The game's own sound as a MediaStream, for the CCN Three Recorder (kit/recorder.js): the master gain is also sent, digitally,
 * to a MediaStreamDestination, so a recording carries exactly what the player hears, never the microphone. null while the
 * sound is switched off (the recording is then picture only) or where the browser has no Web Audio.
 */
export function soundStream() {
  if (!on) return null;
  const c = audio(); if (!c || typeof c.createMediaStreamDestination !== 'function') return null;
  if (!recordDest) { recordDest = c.createMediaStreamDestination(); master.connect(recordDest); }
  return recordDest.stream;
}

/** Puts the "♪ Sound" switch into the page: into the game's score row if there is one, else after the title. */
export function soundSwitch() {
  const b = document.createElement('button');
  b.className = 'quiet sound-switch'; b.type = 'button';
  const show = () => { b.textContent = on ? '♪ Sound on' : '♪ Sound off'; b.setAttribute('aria-pressed', String(on)); };
  b.addEventListener('click', () => { on = !on; try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch {} show(); if (on) { unlock(); play('tick', 0.8); } });
  show();
  const place = document.querySelector('.hud') || document.querySelector('#play') || document.querySelector('main');
  if (place) place.append(b);
  return b;
}
