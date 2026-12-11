import { PIECES, transform } from './engine/pieces.js';
import { rollDice, coordToCell } from './engine/dice.js';
import { solve } from './engine/solver.js';

const SIZE = 6;
const CELL_COUNT = SIZE * SIZE;

const boardEl = document.getElementById('board');
const trayEl = document.getElementById('tray');
const timerEl = document.getElementById('timer');
const statsEl = document.getElementById('stats');
const overlayEl = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayBody = document.getElementById('overlay-body');

const state = {
  blockers: new Set(),
  placed: new Map(),
  orient: new Map(PIECES.map((p) => [p.id, { rot: 0, flip: false }])),
  selected: null,
  history: [],
  start: null,
  timerId: null,
  finished: false,
};

const cellButtons = [];
for (let i = 0; i < CELL_COUNT; i++) {
  const btn = document.createElement('button');
  btn.className = 'cell';
  btn.dataset.idx = i;
  btn.setAttribute('aria-label', coordName(i));
  btn.addEventListener('click', () => onCellClick(i));
  boardEl.appendChild(btn);
  cellButtons.push(btn);
}

function coordName(i) {
  const r = Math.floor(i / SIZE);
  const c = i % SIZE;
  return `${String.fromCharCode(65 + r)}${c + 1}`;
}

function pieceById(id) {
  return PIECES.find((p) => p.id === id);
}

function occupiedCells() {
  const occupied = new Set();
  for (const cells of state.placed.values()) {
    for (const [r, c] of cells) occupied.add(r * SIZE + c);
  }
  return occupied;
}

function canPlace(cells) {
  const occupied = occupiedCells();
  for (const [r, c] of cells) {
    if (r < 0 || r >= SIZE || c < 0 || c >= SIZE) return false;
    const k = r * SIZE + c;
    if (state.blockers.has(k) || occupied.has(k)) return false;
  }
  return true;
}

function placementAt(pieceId, pivotIdx) {
  const piece = pieceById(pieceId);
  const { rot, flip } = state.orient.get(pieceId);
  const shape = transform(piece, rot, flip);
  const pr = Math.floor(pivotIdx / SIZE);
  const pc = pivotIdx % SIZE;
  for (const [sr, sc] of shape) {
    const cells = shape.map(([r, c]) => [r + pr - sr, c + pc - sc]);
    if (canPlace(cells)) return cells;
  }
  return null;
}

function place(pieceId, cells, record = true, countWin = true) {
  state.placed.set(pieceId, cells);
  if (record) state.history.push({ type: 'place', pieceId });
  render();
  if (countWin) checkWin();
}

function pickup(pieceId, record = true) {
  if (!state.placed.has(pieceId)) return false;
  const cells = state.placed.get(pieceId);
  state.placed.delete(pieceId);
  if (record) state.history.push({ type: 'pickup', pieceId, cells });
  render();
  return true;
}

function undo() {
  const last = state.history.pop();
  if (!last) return;
  if (last.type === 'place') state.placed.delete(last.pieceId);
  else state.placed.set(last.pieceId, last.cells);
  render();
}

function onCellClick(idx) {
  const occupied = occupiedCells();
  if (occupied.has(idx) && !state.blockers.has(idx)) {
    for (const [id, cells] of state.placed) {
      if (cells.some(([r, c]) => r * SIZE + c === idx)) {
        pickup(id);
        selectPiece(id);
        return;
      }
    }
  }
  if (!state.selected) return;
  const cells = placementAt(state.selected, idx);
  if (cells) {
    place(state.selected, cells);
    state.selected = null;
    renderTray();
  }
}

function selectPiece(id) {
  state.selected = state.selected === id ? null : id;
  renderTray();
}

function rotateSelected() {
  if (!state.selected) return;
  if (state.placed.has(state.selected)) pickup(state.selected);
  const o = state.orient.get(state.selected);
  o.rot = (o.rot + 1) % 4;
  renderTray();
}

function flipSelected() {
  if (!state.selected) return;
  if (state.placed.has(state.selected)) pickup(state.selected);
  const o = state.orient.get(state.selected);
  o.flip = !o.flip;
  renderTray();
}

function render() {
  const colorOf = new Map();
  for (const [id, cells] of state.placed) {
    const color = pieceById(id).color;
    for (const [r, c] of cells) colorOf.set(r * SIZE + c, color);
  }
  for (let i = 0; i < CELL_COUNT; i++) {
    const btn = cellButtons[i];
    btn.style.background = '';
    btn.classList.remove('blocker', 'filled', 'ghost-ok', 'ghost-bad', 'hint');
    if (state.blockers.has(i)) btn.classList.add('blocker');
    else if (colorOf.has(i)) {
      btn.classList.add('filled');
      btn.style.background = colorOf.get(i);
    }
  }
  updateStatsLine();
}

function renderTray() {
  trayEl.textContent = '';
  for (const piece of PIECES) {
    const { rot, flip } = state.orient.get(piece.id);
    const shape = transform(piece, rot, flip);
    const h = Math.max(...shape.map(([r]) => r)) + 1;
    const w = Math.max(...shape.map(([, c]) => c)) + 1;

    const el = document.createElement('button');
    el.className = 'piece';
    el.dataset.piece = piece.id;
    el.setAttribute('aria-label', `Piece ${piece.label}`);
    if (state.selected === piece.id) el.classList.add('selected');
    if (state.placed.has(piece.id)) el.classList.add('placed');

    const grid = document.createElement('div');
    grid.className = 'piece-grid';
    grid.style.gridTemplateColumns = `repeat(${w}, 1fr)`;
    const cellSet = new Set(shape.map(([r, c]) => `${r},${c}`));
    for (let r = 0; r < h; r++) {
      for (let c = 0; c < w; c++) {
        const sq = document.createElement('span');
        if (cellSet.has(`${r},${c}`)) {
          sq.className = 'piece-cell';
          sq.style.background = piece.color;
        }
        grid.appendChild(sq);
      }
    }
    el.appendChild(grid);
    el.addEventListener('pointerdown', (e) => startDrag(e, piece.id));
    trayEl.appendChild(el);
  }
}

function startDrag(e, pieceId) {
  if (state.finished) return;
  e.preventDefault();
  state.selected = pieceId;
  renderTray();
  if (state.placed.has(pieceId)) return;

  const ghost = document.createElement('div');
  ghost.id = 'drag-ghost';
  const source = e.currentTarget.querySelector('.piece-grid').cloneNode(true);
  ghost.appendChild(source);
  document.body.appendChild(ghost);

  const rect = e.currentTarget.getBoundingClientRect();
  const offX = e.clientX - rect.left;
  const offY = e.clientY - rect.top;
  moveGhost(ghost, e.clientX - offX, e.clientY - offY);
  e.currentTarget.classList.add('dragging');

  let preview = null;
  let lastIdx = -1;

  const onMove = (ev) => {
    moveGhost(ghost, ev.clientX - offX, ev.clientY - offY);
    const idx = cellUnderPointer(ev.clientX, ev.clientY);
    if (idx === lastIdx) return;
    clearGhostHighlights();
    lastIdx = idx;
    preview = null;
    if (idx !== null) {
      preview = placementAt(pieceId, idx);
      const cls = preview ? 'ghost-ok' : 'ghost-bad';
      const show = preview ?? fakeCellsAt(pieceId, idx);
      for (const [r, c] of show) {
        if (r >= 0 && r < SIZE && c >= 0 && c < SIZE) {
          cellButtons[r * SIZE + c].classList.add(cls);
        }
      }
    }
  };

  const onUp = (ev) => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    ghost.remove();
    clearGhostHighlights();
    const idx = cellUnderPointer(ev.clientX, ev.clientY);
    const cells = idx !== null ? placementAt(pieceId, idx) : preview;
    if (cells) {
      place(pieceId, cells);
      state.selected = null;
    }
    renderTray();
  };

  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
}

function fakeCellsAt(pieceId, pivotIdx) {
  const piece = pieceById(pieceId);
  const { rot, flip } = state.orient.get(pieceId);
  const shape = transform(piece, rot, flip);
  const pr = Math.floor(pivotIdx / SIZE);
  const pc = pivotIdx % SIZE;
  const [sr, sc] = shape[0];
  return shape.map(([r, c]) => [r + pr - sr, c + pc - sc]);
}

function cellUnderPointer(x, y) {
  const rect = boardEl.getBoundingClientRect();
  if (x < rect.left || x >= rect.right || y < rect.top || y >= rect.bottom) return null;
  const c = Math.floor(((x - rect.left) / rect.width) * SIZE);
  const r = Math.floor(((y - rect.top) / rect.height) * SIZE);
  return Math.min(r, SIZE - 1) * SIZE + Math.min(c, SIZE - 1);
}

function moveGhost(ghost, x, y) {
  ghost.style.left = `${x}px`;
  ghost.style.top = `${y}px`;
}

function clearGhostHighlights() {
  for (const btn of cellButtons) btn.classList.remove('ghost-ok', 'ghost-bad');
}

function checkWin() {
  if (state.finished) return;
  const free = CELL_COUNT - state.blockers.size;
  let covered = 0;
  for (const cells of state.placed.values()) covered += cells.length;
  if (covered === free && state.placed.size === PIECES.length) win();
}

function elapsed() {
  return state.start ? Date.now() - state.start : 0;
}

function formatTime(ms) {
  const s = Math.floor(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function startTimer() {
  clearInterval(state.timerId);
  state.start = Date.now();
  state.timerId = setInterval(() => {
    timerEl.textContent = formatTime(elapsed());
  }, 250);
  timerEl.textContent = '00:00';
}

function stopTimer() {
  clearInterval(state.timerId);
  state.timerId = null;
}

function loadStats() {
  try {
    return JSON.parse(localStorage.getItem('gs-stats')) ?? { games: 0, wins: 0, bestMs: null };
  } catch {
    return { games: 0, wins: 0, bestMs: null };
  }
}

function saveStats(stats) {
  localStorage.setItem('gs-stats', JSON.stringify(stats));
}

function updateStatsLine() {
  const stats = loadStats();
  statsEl.textContent = stats.wins
    ? `${stats.wins} win${stats.wins === 1 ? '' : 's'} · best ${stats.bestMs ? formatTime(stats.bestMs) : '—'}`
    : '';
}

function win() {
  state.finished = true;
  stopTimer();
  const ms = elapsed();
  const stats = loadStats();
  stats.games += 1;
  stats.wins += 1;
  const isBest = stats.bestMs === null || ms < stats.bestMs;
  if (isBest) stats.bestMs = ms;
  saveStats(stats);

  overlayTitle.textContent = isBest ? 'New best time!' : 'Square completed!';
  overlayBody.textContent = `Time: ${formatTime(ms)} · Best: ${formatTime(stats.bestMs)}`;
  overlayEl.hidden = false;
  updateStatsLine();
}

function newGame() {
  overlayEl.hidden = true;
  state.finished = false;
  state.blockers = new Set(rollDice().map((coord) => {
    const [r, c] = coordToCell(coord);
    return r * SIZE + c;
  }));
  state.placed = new Map();
  state.history = [];
  state.selected = null;
  for (const o of state.orient.values()) {
    o.rot = 0;
    o.flip = false;
  }
  startTimer();
  render();
  renderTray();
}

function hint() {
  if (state.finished) return;
  const fixed = [...state.placed.entries()].map(([id, cells]) => ({ piece: pieceById(id), cells }));
  const solution = solve(
    [...state.blockers].map((k) => [Math.floor(k / SIZE), k % SIZE]),
    { fixed },
  );
  if (!solution || solution.length === 0) {
    overlayTitle.textContent = 'No hint available';
    overlayBody.textContent = 'The current position cannot be completed. Try Undo.';
    overlayEl.hidden = false;
    return;
  }
  const { piece, cells } = solution[0];
  const sorted = (arr) => JSON.stringify([...arr].sort((a, b) => a[0] - b[0] || a[1] - b[1]));
  outer: for (const flipTry of [false, true]) {
    for (let rotTry = 0; rotTry < 4; rotTry++) {
      if (sorted(transform(piece, rotTry, flipTry)) === sorted(cells)) {
        state.orient.set(piece.id, { rot: rotTry, flip: flipTry });
        break outer;
      }
    }
  }
  state.selected = piece.id;
  renderTray();
  for (const [r, c] of cells) cellButtons[r * SIZE + c].classList.add('hint');
  setTimeout(() => {
    for (const [r, c] of cells) cellButtons[r * SIZE + c].classList.remove('hint');
  }, 2000);
}

function solveBoard() {
  if (state.finished) return;
  const solution = solve([...state.blockers].map((k) => [Math.floor(k / SIZE), k % SIZE]));
  if (!solution) {
    overlayTitle.textContent = 'No solution';
    overlayBody.textContent = 'This blocker set cannot be completed.';
    overlayEl.hidden = false;
    return;
  }
  state.placed = new Map();
  state.history = [];
  state.selected = null;
  solution.forEach(({ piece, cells }, i) => {
    setTimeout(() => place(piece.id, cells, false, false), i * 140);
  });
  setTimeout(() => {
    state.finished = true;
    stopTimer();
  }, solution.length * 140 + 50);
}

document.getElementById('btn-new').addEventListener('click', newGame);
document.getElementById('btn-rotate').addEventListener('click', rotateSelected);
document.getElementById('btn-flip').addEventListener('click', flipSelected);
document.getElementById('btn-undo').addEventListener('click', undo);
document.getElementById('btn-hint').addEventListener('click', hint);
document.getElementById('btn-solve').addEventListener('click', solveBoard);
document.getElementById('btn-again').addEventListener('click', newGame);
overlayEl.addEventListener('click', (e) => {
  if (e.target === overlayEl) overlayEl.hidden = true;
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'r' || e.key === 'R') rotateSelected();
  else if (e.key === 'f' || e.key === 'F') flipSelected();
  else if (e.key === 'u' || e.key === 'U') undo();
  else if (e.key === 'n' || e.key === 'N') newGame();
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js');
  });
}

newGame();
