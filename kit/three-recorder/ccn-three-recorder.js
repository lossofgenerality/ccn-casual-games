// CCN Three Recorder · records a three.js scene (any canvas) as video, on the device
// © Computational Classnotes · CC BY-NC-SA 4.0
//
// One line in any CCN page adds a recorder panel to it:
//
//   import { attachThreeRecorder } from './src/ccn-three-recorder.js';
//   const recorder = attachThreeRecorder({ canvas: renderer.domElement, renderAt, setSize, name: 'my-page' });
//
//   canvas    the canvas the scene is drawn on (required)
//   renderAt  (seconds) => draws the scene as it is at that time; needed for the exact film (Make film)
//   setSize   (width, height) => resizes the renderer and camera; lets the film be made at 1280×720 or 1920×1080
//   name      the start of the saved files' names
//   audio     the scene's own sound, recorded digitally with the live recording (optional): a MediaStream, or a function
//             returning one when Record is pressed, for example () => audioContext.createMediaStreamDestination().stream.
//             Only sound the page itself makes is recorded, never the microphone.
//   style     false: the page links ccn-three-recorder.css itself (for a security policy that refuses inline styles)
//   key       the key that starts and stops a recording ('r'); null for none
//   films     false hides the exact-film controls (default: true when renderAt is given)
//   folded    true starts the panel as a small bar with ● and +
//   onFile    ({ file, bytes, type, again }) => called when a file is saved (again: by ⤓ Save), e.g. for a log
//
// Two ways of recording:
//   1. Record (live): the canvas as it plays, through canvas.captureStream() and MediaRecorder; MP4 where the browser
//      writes it (Chrome, Edge, Safari), otherwise WebM (Firefox). Real time: a slow device records its dropped frames.
//   2. Make film (exact): every frame drawn by renderAt at a fixed time step and encoded by WebCodecs, written into an
//      MP4 by Mediabunny (MPL-2.0). Smooth at any size, however slowly each frame draws.
//
// The page's own animation loop should not draw while a film is being made: test recorder.isMakingFilm().
// recorder.busy() is true while recording or making a film (the Update button waits for it).
// Nothing leaves the device: the files are saved to the user's downloads.

const FILM_LIB = new URL('../vendor/mediabunny/mediabunny-film.js', import.meta.url).href;

// Formats to try for live recording, best first. With no sound, video-only strings are asked for (a codec list that
// names an audio codec for a stream without sound is refused or left empty by some browsers). Firefox's recorder writes
// WebM (VP8) and not MP4, so WebM comes first there.
function liveTypes(withAudio) {
  const mp4 = withAudio ? ['video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4;codecs=avc1,opus', 'video/mp4'] : ['video/mp4;codecs=avc1', 'video/mp4'];
  const webm = withAudio ? ['video/webm;codecs=vp8,opus', 'video/webm;codecs=vp9,opus', 'video/webm']
                         : ['video/webm;codecs=vp8', 'video/webm;codecs=vp9', 'video/webm'];
  const firefox = /firefox\//i.test(navigator.userAgent);
  return (firefox ? [...webm, ...mp4] : [...mp4, ...webm]).map((t) => [t, t.startsWith('video/mp4') ? 'mp4' : 'webm']);
}

const CSS = `
.ccnsr{position:fixed;right:max(12px,env(safe-area-inset-right));bottom:max(12px,env(safe-area-inset-bottom));z-index:9999;
  width:min(300px,calc(100vw - 24px));background:#17202B;color:#F2F4F7;border:1px solid #FA8F2B;border-radius:12px;
  font:13px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.45)}
.ccnsr header{display:flex;align-items:center;gap:8px;padding:8px 10px;border-bottom:1px solid #2c394b;cursor:default}
.ccnsr header b{flex:1;font-weight:700} .ccnsr header b span{color:#FFB26B}
.ccnsr button{font:inherit;color:#17202B;background:#FA8F2B;border:0;border-radius:8px;padding:7px 10px;font-weight:700;cursor:pointer}
.ccnsr button.ghost{background:transparent;color:#F2F4F7;border:1px solid #3a4a60;padding:2px 8px}
.ccnsr button:disabled{opacity:.45;cursor:default}
.ccnsr .body{padding:10px;display:grid;gap:8px}
.ccnsr .row{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.ccnsr label{display:flex;gap:4px;align-items:center}
.ccnsr input,.ccnsr select{font:inherit;background:#0f1722;color:#F2F4F7;border:1px solid #3a4a60;border-radius:6px;padding:3px 5px}
.ccnsr input[type=number]{width:4.2em}
.ccnsr .rec{background:#ff3b30;color:#fff}
.ccnsr .dot{display:inline-block;width:9px;height:9px;border-radius:50%;background:#ff3b30;animation:ccnsrblink 1s steps(2) infinite}
@keyframes ccnsrblink{50%{opacity:.2}}
.ccnsr progress{width:100%;height:8px;accent-color:#FA8F2B}
.ccnsr .say{color:#c9d2e3;min-height:1.4em;word-break:break-word}
.ccnsr.min .body{display:none}
.ccnsr .mini{display:none;padding:3px 9px;background:#ff3b30;color:#fff}
.ccnsr.min .mini{display:inline-block}
.ccnsr.min{width:auto}
.ccnsr.min header{border-bottom:0}
.ccnsr [hidden]{display:none!important}
`;
/** The panel's style, for pages whose security policy refuses inline styles: save it as a file and pass style: false. */
export const RECORDER_CSS = CSS;

function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) k === 'textContent' ? (e.textContent = v) : e.setAttribute(k, v);
  e.append(...kids);
  return e;
}

function stamp() {
  const d = new Date(), p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

function save(blob, filename) {
  const a = el('a', { href: URL.createObjectURL(blob), download: filename });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
}

const even = (n) => Math.max(2, Math.round(n / 2) * 2);

/** Adds the recorder panel to the page and returns its controls. */
export function attachThreeRecorder({ canvas, renderAt = null, setSize = null, name = 'ccn-three', audio = null, parent = document.body,
  style = true, key = 'r', films = !!renderAt, folded = false, onFile = null } = {}) {
  if (!canvas) throw new Error('attachThreeRecorder: a canvas is required');
  if (style && !document.getElementById('ccnsr-style')) document.head.append(el('style', { id: 'ccnsr-style', textContent: CSS }));
  const keyName = key ? String(key).toLowerCase() : null;

  let recorder = null, chunks = [], recStart = 0, timer = 0, film = null;

  const say = el('div', { class: 'say', role: 'status', 'aria-live': 'polite' });
  const recBtn = el('button', { class: 'rec', type: 'button', title: `Record the scene as it plays${keyName ? ` (key ${keyName.toUpperCase()})` : ''}` }, '● Record');
  const miniBtn = el('button', { class: 'mini', type: 'button', title: recBtn.title, 'aria-label': 'Record' }, '●');
  const recTime = el('span', { hidden: '' });
  const secs = el('input', { type: 'number', min: '1', max: '600', step: '1', value: '10', 'aria-label': 'Film length in seconds' });
  const fps = el('select', { 'aria-label': 'Frames per second' }, el('option', { value: '30' }, '30 fps'), el('option', { value: '60' }, '60 fps'));
  const size = el('select', { 'aria-label': 'Film size' },
    el('option', { value: 'shown' }, 'as shown'), el('option', { value: '1280x720' }, '1280 × 720'), el('option', { value: '1920x1080' }, '1920 × 1080'));
  const filmBtn = el('button', { type: 'button', title: 'Make a smooth film, frame by frame' }, '⤓ Make film');
  const cancelBtn = el('button', { type: 'button', class: 'ghost', hidden: '' }, 'Cancel');
  const bar = el('progress', { max: '1', value: '0', hidden: '' });
  const saveBtn = el('button', { type: 'button', hidden: '', title: 'Save the last recording or film to your downloads' }, '⤓ Save');
  let lastFile = null; // { blob, file }
  const minBtn = el('button', { type: 'button', class: 'ghost', title: 'Hide or show the recorder', 'aria-label': 'Hide or show the recorder' }, '–');

  if (!renderAt) { filmBtn.disabled = true; filmBtn.title = 'This page does not offer exact films (no renderAt).'; }
  if (!setSize) { size.disabled = true; size.title = 'This page records at the size shown.'; }

  const filmRow = el('div', { class: 'row' }, el('label', {}, secs, 's'), fps, size);
  const panel = el('section', { class: 'ccnsr', 'aria-label': 'CCN Three Recorder' },
    el('header', {}, el('b', {}, 'CCN ', el('span', {}, 'Three Recorder')), miniBtn, minBtn),
    el('div', { class: 'body' },
      el('div', { class: 'row' }, recBtn, recTime),
      filmRow,
      el('div', { class: 'row' }, filmBtn, cancelBtn, saveBtn),
      bar, say));
  if (!films) { filmRow.hidden = true; filmBtn.hidden = true; }
  parent.append(panel);
  const fold = (on) => { panel.classList.toggle('min', on); minBtn.textContent = on ? '+' : '–'; };
  minBtn.onclick = () => fold(!panel.classList.contains('min'));
  if (folded) fold(true);
  // the small ● in the folded bar mirrors the Record button
  miniBtn.onclick = () => recBtn.click();
  new MutationObserver(() => { miniBtn.textContent = recBtn.textContent.startsWith('■') ? '■ ' + (recTime.hidden ? '' : recTime.textContent.replace(/^\s*/, '')) : '●'; miniBtn.disabled = recBtn.disabled; })
    .observe(recBtn.parentNode, { subtree: true, childList: true, characterData: true, attributes: true });

  const setSay = (t) => { say.textContent = t; };

  /** Offers a finished file: saves it at once where the browser allows, and keeps the Save button for a click. */
  function offer(blob, file, text) {
    lastFile = { blob, file };
    saveBtn.hidden = false;
    saveBtn.textContent = `⤓ Save ${file.endsWith('.webm') ? 'WebM' : 'MP4'}`;
    try { save(blob, file); } catch (e) {}
    setSay(`${text} If nothing appeared in your downloads, press ⤓ Save.`);
    if (onFile) try { onFile({ file, bytes: blob.size, type: blob.type }); } catch (e) {}
  }
  saveBtn.onclick = () => { if (lastFile) { save(lastFile.blob, lastFile.file); if (onFile) try { onFile({ file: lastFile.file, bytes: lastFile.blob.size, type: lastFile.blob.type, again: true }); } catch (e) {} } };

  /* ---------- 1. Record (live) ---------- */
  /** The scene's sound at this moment, if it has any: a MediaStream with an audio track, or null. */
  function sound() {
    let st = null;
    try { st = typeof audio === 'function' ? audio() : audio; } catch (e) { st = null; }
    return st && st.getAudioTracks && st.getAudioTracks().some((t) => t.readyState === 'live') ? st : null;
  }
  let liveWithSound = false;
  function liveCandidates() {
    if (!window.MediaRecorder || !canvas.captureStream) return [];
    return liveTypes(!!sound()).filter(([t]) => MediaRecorder.isTypeSupported(t));
  }
  function liveType() { return liveCandidates()[0] || null; }

  let stopping = false, stopGuard = 0, liveStream = null, liveMime = '', liveExt = '', liveTry = 0, healthCheck = 0, liveBytes = 0;
  let waitingForFrames = false, recordingSay = '';
  /** Asks the canvas for a frame now (a canvas gives frames only when drawn; a game waiting to start draws nothing). */
  const askFrame = () => { try { const v = liveStream && liveStream.getVideoTracks()[0]; if (v && typeof v.requestFrame === 'function') v.requestFrame(); } catch (e) {} };

  function finishRecording() {
    if (!recorder) return;
    clearInterval(timer); clearTimeout(stopGuard); clearTimeout(healthCheck);
    const blob = new Blob(chunks, { type: liveMime.split(';')[0] });
    const file = `${name}-${stamp()}.${liveExt}`;
    if (liveStream) for (const t of liveStream.getTracks()) t.stop();
    recorder = null; stopping = false; liveStream = null;
    recBtn.textContent = '● Record'; recBtn.disabled = false; recTime.hidden = true; filmBtn.disabled = !renderAt;
    if (!blob.size) return setSay(waitingForFrames
      ? 'Nothing was recorded: nothing was drawn while recording (the scene did not move). Start the game or move the view, then record.'
      : `Nothing was recorded: this browser gave no video (${liveMime}). Try Make film, or another browser.`);
    offer(blob, file, `Recorded ${file} (${(blob.size / 1e6).toFixed(1)} MB${liveWithSound ? ', with sound' : ''}).`);
  }

  function startRecording(attempt = 0) {
    if ((recorder && attempt === 0) || film) return;
    const candidates = liveCandidates();
    const chosen = candidates[attempt];
    if (!chosen) return setSay(attempt ? 'This browser gave no video in any format. Try Make film, or another browser.' : 'This browser cannot record a canvas. Try Make film, or another browser.');
    liveTry = attempt;
    [liveMime, liveExt] = chosen;
    liveStream = canvas.captureStream(Number(fps.value));
    const st = sound(); liveWithSound = !!st;
    if (st) for (const t of st.getAudioTracks()) liveStream.addTrack(t.clone()); // a clone, so that stopping it leaves the page's sound playing
    chunks = []; liveBytes = 0; waitingForFrames = false;
    try { recorder = new MediaRecorder(liveStream, { mimeType: liveMime, videoBitsPerSecond: 8e6 }); }
    catch (e) { for (const t of liveStream.getTracks()) t.stop(); recorder = null; return startRecording(attempt + 1); }
    recorder.ondataavailable = (e) => {
      if (!e.data || !e.data.size) return;
      chunks.push(e.data); liveBytes += e.data.size;
      if (waitingForFrames) { waitingForFrames = false; setSay(recordingSay); }   // the scene moved: the recording has begun
    };
    recorder.onstop = () => setTimeout(finishRecording, 0); // let a last dataavailable arrive first
    recorder.onerror = (e) => { setSay(`The recording stopped with an error: ${(e.error && e.error.message) || e.type}`); finishRecording(); };
    try { recorder.start(1000); askFrame(); }
    catch (e) { for (const t of liveStream.getTracks()) t.stop(); recorder = null; return startRecording(attempt + 1); }
    if (attempt === 0) {
      recStart = performance.now();
      recBtn.textContent = '■ Stop'; filmBtn.disabled = true; saveBtn.hidden = true;
      recTime.hidden = false;
      const tick = () => { const s = Math.floor((performance.now() - recStart) / 1000); recTime.replaceChildren(el('span', { class: 'dot' }), ` ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`); };
      tick(); timer = setInterval(tick, 500);
    }
    recordingSay = `Recording (${liveExt.toUpperCase()}${liveWithSound ? ', with the scene\'s sound' : ', picture only'}). Press Stop${keyName ? `, or ${keyName.toUpperCase()},` : ''} to save.`;
    setSay(recordingSay);
    // no data after 2.5 s: ask the recorder for what it holds (Chrome's MP4 with sound keeps everything until asked or
    // stopped); still nothing half a second later means this format is not working here (Firefox's MP4): switch.
    clearTimeout(healthCheck);
    healthCheck = setTimeout(() => {
      if (!recorder || stopping || liveBytes > 0) return;
      askFrame();
      try { recorder.requestData(); } catch (e) {}
      healthCheck = setTimeout(() => {
        if (!recorder || stopping || liveBytes > 0) return;
        const cands = liveCandidates();
        const next = cands.findIndex(([, ext], i) => i > attempt && ext !== liveExt); // the other container, not another variant of this one
        // Nothing else to try, or already switched once: the format is not at fault but the canvas, which is not being drawn
        // (a game waiting to start). Firefox writes nothing until a first frame comes; keep recording and wait for the scene to move.
        if (next < 0 || attempt > 0) {
          waitingForFrames = true;
          setSay('Recording, but nothing has been drawn yet: the recording begins when the scene moves (start the game, or turn the view).');
          const nudge = () => { if (!recorder || liveBytes > 0) return; askFrame(); try { recorder.requestData(); } catch (e) {} healthCheck = setTimeout(nudge, 1000); };
          healthCheck = setTimeout(nudge, 1000);
          return;
        }
        const r = recorder; r.ondataavailable = null; r.onstop = null; r.onerror = null;
        try { r.stop(); } catch (e) {}
        for (const t of liveStream.getTracks()) t.stop();
        recorder = null;
        setSay(`No video came in ${liveExt.toUpperCase()} (${liveMime}); trying the next format…`);
        startRecording(next);
        if (!recorder) { clearInterval(timer); recBtn.textContent = '● Record'; recTime.hidden = true; filmBtn.disabled = !renderAt; }
      }, 600);
    }, 2500);
  }

  function stopRecording() {
    if (!recorder || stopping) return;
    stopping = true; recBtn.disabled = true; recBtn.textContent = 'Saving…'; setSay('Finishing the recording…');
    try { if (recorder.state === 'recording' && recorder.requestData) recorder.requestData(); } catch (e) {}
    try { if (recorder.state !== 'inactive') recorder.stop(); else finishRecording(); } catch (e) { finishRecording(); }
    stopGuard = setTimeout(finishRecording, 4000); // some browsers fire their stop event late, or not at all
  }
  recBtn.onclick = () => (recorder ? stopRecording() : startRecording(0));

  /* ---------- 2. Make film (exact, frame by frame) ---------- */
  async function makeFilm() {
    if (!renderAt || film) return;
    if (!('VideoEncoder' in window)) return setSay('This browser cannot make exact films (no WebCodecs). Use Record instead.');
    const seconds = Math.min(600, Math.max(1, Number(secs.value) || 10));
    const rate = Number(fps.value);
    const shown = { w: canvas.width, h: canvas.height };
    let w = even(shown.w), h = even(shown.h);
    if (size.value !== 'shown') [w, h] = size.value.split('x').map(Number);
    const frames = Math.round(seconds * rate);

    film = { cancelled: false };
    filmBtn.disabled = true; recBtn.disabled = true; cancelBtn.hidden = false; bar.hidden = false; bar.value = 0; saveBtn.hidden = true;
    setSay('Preparing the film…');
    try {
      const mb = await import(FILM_LIB);
      const codec = await mb.getFirstEncodableVideoCodec(['avc', 'vp9', 'av1', 'vp8'], { width: w, height: h });
      if (!codec) throw new Error('no video codec can be encoded at this size in this browser');
      const webm = codec === 'vp8';
      const output = new mb.Output({ format: webm ? new mb.WebMOutputFormat() : new mb.Mp4OutputFormat(), target: new mb.BufferTarget() });
      if (setSize && (w !== shown.w || h !== shown.h)) setSize(w, h);
      if (canvas.width !== w || canvas.height !== h) { w = even(canvas.width); h = even(canvas.height); }
      const source = new mb.CanvasSource(canvas, { codec, quality: mb.QUALITY_VERY_HIGH, sizeChangeBehavior: 'contain' });
      output.addVideoTrack(source, { frameRate: rate });
      await output.start();
      for (let i = 0; i < frames; i++) {
        if (film.cancelled) break;
        const t = i / rate;
        renderAt(t);
        await source.add(t, 1 / rate);
        if (i % 5 === 0) { bar.value = i / frames; setSay(`Making the film: frame ${i + 1} of ${frames}`); await new Promise((r) => setTimeout(r, 0)); }
      }
      if (film.cancelled) { await output.cancel(); setSay('The film was cancelled; nothing was saved.'); }
      else {
        await output.finalize();
        const ext = webm ? 'webm' : 'mp4';
        const blob = new Blob([output.target.buffer], { type: output.format.mimeType });
        const file = `${name}-film-${stamp()}.${ext}`;
        const quiet = sound() ? ' Films are picture only for now; Record keeps the sound.' : '';
        offer(blob, file, `Made ${file}: ${seconds} s at ${rate} fps, ${w} × ${h}, ${codec.toUpperCase()} (${(blob.size / 1e6).toFixed(1)} MB).${quiet}`);
        panel.dataset.lastFilm = JSON.stringify({ file, bytes: blob.size, codec, w, h, frames, rate });
      }
    } catch (e) {
      setSay(`The film could not be made: ${e.message || e}`);
      panel.dataset.lastError = String(e && e.message || e);
    } finally {
      if (setSize) setSize(shown.w, shown.h);
      film = null; bar.hidden = true; cancelBtn.hidden = true; recBtn.disabled = false; filmBtn.disabled = !renderAt;
    }
  }
  filmBtn.onclick = makeFilm;
  cancelBtn.onclick = () => { if (film) film.cancelled = true; };

  if (keyName) window.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() !== keyName || e.metaKey || e.ctrlKey || e.altKey || /input|select|textarea/i.test(e.target.tagName) || film) return;
    recorder ? stopRecording() : startRecording(0);
  });

  setSay(liveType() ? 'Ready.' : films ? 'Ready: exact films only (this browser cannot record live).' : 'This browser cannot record a canvas.');

  return {
    busy: () => !!recorder || !!film,
    lastFile: () => lastFile && { file: lastFile.file, bytes: lastFile.blob.size },
    isMakingFilm: () => !!film,
    startRecording: () => startRecording(0), stopRecording, makeFilm,
    liveFormat: () => (liveType() || [null, null])[1],
    liveFormats: () => liveCandidates().map(([t]) => t),
    hasSound: () => !!sound(),
    panel,
  };
}
