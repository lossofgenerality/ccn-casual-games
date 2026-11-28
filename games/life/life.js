// CCN Casual Games · Game of Life · the page. Runs on the device; the CCN Cloud can run the same board far ahead.
// © Computational Classnotes · CC BY-NC-SA 4.0
import * as L from './life-rules.js';
import { Rng, freshSeed } from '../../kit/rng.js';
import { callKernel } from '../../kit/kernel.js';
import { el, footer, cloudStatus, offlineReady } from '../../kit/ui.js';

const $ = (id) => document.getElementById(id);
const cv = $('board'), ctx = cv.getContext('2d');
let n = 40, grid = L.emptyGrid(n, n), gen = 0, timer = null;

function draw() {
  const px = cv.width / n;
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, cv.width, cv.height);
  if (px >= 6) { ctx.strokeStyle = '#f1e9df'; ctx.lineWidth = 1; for (let i = 0; i <= n; i++) { ctx.beginPath(); ctx.moveTo(i * px, 0); ctx.lineTo(i * px, cv.height); ctx.moveTo(0, i * px); ctx.lineTo(cv.width, i * px); ctx.stroke(); } }
  ctx.fillStyle = '#fa8f2b';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (grid[r][c]) ctx.fillRect(c * px + 0.5, r * px + 0.5, px - 1, px - 1);
  $('gen').textContent = `Generation ${gen}`;
  $('pop').textContent = `Alive: ${L.population(grid)}`;
}
function resize() {
  const dpr = Math.min(3, window.devicePixelRatio || 1), w = Math.min(640, cv.clientWidth || 600);
  cv.width = cv.height = Math.round(w * dpr);
  draw();
}
function tick() { grid = L.step(grid); gen++; draw(); }
function play(on) {
  clearInterval(timer); timer = null;
  if (on) timer = setInterval(tick, 1000 / Number($('speed').value));
  $('play').textContent = on ? '⏸ Pause' : '▶ Run';
}
function newBoard(size) { play(false); n = size; grid = L.emptyGrid(n, n); gen = 0; draw(); }

cv.addEventListener('click', (e) => {
  const rect = cv.getBoundingClientRect();
  const r = Math.floor(((e.clientY - rect.top) / rect.height) * n), c = Math.floor(((e.clientX - rect.left) / rect.width) * n);
  const key = $('pattern').value;
  if (!key) grid[r][c] = grid[r][c] ? 0 : 1;
  else for (const [dr, dc] of L.PATTERNS[key].cells) grid[(r + dr) % n][(c + dc) % n] = 1;
  draw();
});
cv.addEventListener('keydown', (e) => { if (e.key === ' ') { play(!timer); e.preventDefault(); } else if (e.key === 's') tick(); });
$('play').addEventListener('click', () => play(!timer));
$('step').addEventListener('click', () => { play(false); tick(); });
$('clear').addEventListener('click', () => newBoard(n));
$('random').addEventListener('click', () => {
  play(false); const rng = new Rng(freshSeed()); grid = L.emptyGrid(n, n);
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) grid[r][c] = rng.below(100) < 28 ? 1 : 0;
  gen = 0; draw();
});
$('size').addEventListener('change', () => newBoard(Number($('size').value)));
$('speed').addEventListener('input', () => { if (timer) play(true); });
for (const [k, p] of Object.entries(L.PATTERNS)) $('pattern').append(el('option', { value: k }, p.name));

$('ask').addEventListener('click', async () => {
  play(false);
  const steps = Number($('far').value);
  $('answer').className = 'small muted'; $('answer').textContent = 'Asking the CCN Cloud…';
  const r = await callKernel('lifeRun', { rows: n, cols: n, cells: L.liveCells(grid), steps });
  if (!r.ok) { $('answer').className = 'small refused'; $('answer').textContent = r.unreachable ? 'The CCN Cloud cannot be reached just now.' : r.error; return; }
  const mine = L.run(grid, steps);
  const agree = JSON.stringify(L.liveCells(mine.grid)) === JSON.stringify(r.cells);
  grid = L.fromCells(n, n, r.cells); gen += steps; draw();
  $('answer').className = agree ? 'small confirmed' : 'small refused';
  $('answer').textContent = `${steps} generations later: ${r.cells.length} alive. ${agree ? 'This device agrees with the CCN Cloud, square for square.' : 'This device does not agree with the CCN Cloud; please report it.'}`;
});

addEventListener('resize', resize);
footer(); offlineReady('../../');
for (const [r, c] of L.PATTERNS.gun.cells) grid[r + 4][c + 2] = 1;
resize();
cloudStatus($('cloud'));
