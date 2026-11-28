// CCN Casual Games · Game of Life · the rules (Conway: born with 3 neighbours, survives with 2 or 3)
// The board wraps at its edges (a torus), as CellularAutomaton does in the Wolfram Language; the CCN Cloud's
// lifeRun gives the same generations (tests/life-records.json).
// © Computational Classnotes · CC BY-NC-SA 4.0

export const MIN_SIZE = 8, MAX_SIZE = 120, MAX_STEPS = 1000;

/** An empty board: rows × cols of 0. */
export function emptyGrid(rows, cols) {
  check(rows, cols);
  return Array.from({ length: rows }, () => new Array(cols).fill(0));
}

/** A board from a list of live cells [[r, c], …]; cells outside the board are refused. */
export function fromCells(rows, cols, cells) {
  const g = emptyGrid(rows, cols);
  for (const [r, c] of cells) {
    if (!Number.isInteger(r) || !Number.isInteger(c) || r < 0 || c < 0 || r >= rows || c >= cols) throw new Error('cell outside the board');
    g[r][c] = 1;
  }
  return g;
}

/** The live cells of a board, in reading order. */
export function liveCells(g) {
  const out = [];
  g.forEach((row, r) => row.forEach((v, c) => { if (v) out.push([r, c]); }));
  return out;
}

/** The number of live cells. */
export function population(g) {
  let n = 0; for (const row of g) for (const v of row) n += v; return n;
}

/** One generation, the edges wrapping. */
export function step(g) {
  const rows = g.length, cols = g[0].length;
  const next = emptyGrid(rows, cols);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    let n = 0;
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      if (dr || dc) n += g[(r + dr + rows) % rows][(c + dc + cols) % cols];
    }
    next[r][c] = n === 3 || (n === 2 && g[r][c]) ? 1 : 0;
  }
  return next;
}

/** `steps` generations; returns the last board and the population after each step. */
export function run(g, steps) {
  if (!Number.isInteger(steps) || steps < 0 || steps > MAX_STEPS) throw new Error('steps');
  const pops = [];
  for (let i = 0; i < steps; i++) { g = step(g); pops.push(population(g)); }
  return { grid: g, population: pops };
}

/** Patterns to place, as live cells relative to their top-left corner. */
export const PATTERNS = {
  glider: { name: 'Glider', cells: [[0, 1], [1, 2], [2, 0], [2, 1], [2, 2]] },
  blinker: { name: 'Blinker', cells: [[0, 0], [0, 1], [0, 2]] },
  toad: { name: 'Toad', cells: [[0, 1], [0, 2], [0, 3], [1, 0], [1, 1], [1, 2]] },
  lwss: { name: 'Light spaceship', cells: [[0, 1], [0, 4], [1, 0], [2, 0], [2, 4], [3, 0], [3, 1], [3, 2], [3, 3]] },
  rpentomino: { name: 'R-pentomino', cells: [[0, 1], [0, 2], [1, 0], [1, 1], [2, 1]] },
  acorn: { name: 'Acorn', cells: [[0, 1], [1, 3], [2, 0], [2, 1], [2, 4], [2, 5], [2, 6]] },
  pulsar: { name: 'Pulsar', cells: (() => { const q = []; const a = [2, 3, 4, 8, 9, 10];
    for (const x of a) for (const y of [0, 5, 7, 12]) { q.push([y, x]); q.push([x, y]); } return q; })() },
  gun: { name: 'Glider gun', cells: [[4, 0], [4, 1], [5, 0], [5, 1], [4, 10], [5, 10], [6, 10], [3, 11], [7, 11], [2, 12], [8, 12], [2, 13], [8, 13], [5, 14], [3, 15], [7, 15], [4, 16], [5, 16], [6, 16], [5, 17], [2, 20], [3, 20], [4, 20], [2, 21], [3, 21], [4, 21], [1, 22], [5, 22], [0, 24], [1, 24], [5, 24], [6, 24], [2, 34], [3, 34], [2, 35], [3, 35]] },
};

function check(rows, cols) {
  for (const n of [rows, cols]) if (!Number.isInteger(n) || n < MIN_SIZE || n > MAX_SIZE) throw new Error('size');
}
