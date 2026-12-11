export const PIECES = [
  { id: 'single', label: 'Single', color: '#ef4444', cells: [[0, 0]] },
  { id: 'domino', label: 'Domino', color: '#3b82f6', cells: [[0, 0], [0, 1]] },
  { id: 'bar3', label: 'Bar 3', color: '#a855f7', cells: [[0, 0], [0, 1], [0, 2]] },
  { id: 'corner3', label: 'Corner', color: '#14b8a6', cells: [[0, 0], [0, 1], [1, 0]] },
  { id: 'square4', label: 'Square', color: '#eab308', cells: [[0, 0], [0, 1], [1, 0], [1, 1]] },
  { id: 'bar4', label: 'Bar 4', color: '#f97316', cells: [[0, 0], [0, 1], [0, 2], [0, 3]] },
  { id: 'tee4', label: 'T', color: '#22c55e', cells: [[0, 0], [0, 1], [0, 2], [1, 1]] },
  { id: 'el4', label: 'L', color: '#ec4899', cells: [[0, 0], [0, 1], [0, 2], [1, 2]] },
  { id: 'ess4', label: 'S', color: '#64748b', cells: [[0, 0], [0, 1], [1, 1], [1, 2]] },
];

const key = (cells) => cells.map(([r, c]) => `${r},${c}`).sort().join(';');

function normalize(cells) {
  const minR = Math.min(...cells.map(([r]) => r));
  const minC = Math.min(...cells.map(([, c]) => c));
  const out = cells.map(([r, c]) => [r - minR, c - minC]);
  out.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return out;
}

function rotate(cells) {
  return normalize(cells.map(([r, c]) => [c, -r]));
}

function flip(cells) {
  return normalize(cells.map(([r, c]) => [r, -c]));
}

export function orientations(piece) {
  const seen = new Set();
  const result = [];
  let current = normalize(piece.cells.map(([r, c]) => [r, c]));
  for (let f = 0; f < 2; f++) {
    for (let rot = 0; rot < 4; rot++) {
      const k = key(current);
      if (!seen.has(k)) {
        seen.add(k);
        result.push(current);
      }
      current = rotate(current);
    }
    current = flip(current);
  }
  return result;
}

export const ORIENTATIONS = new Map(PIECES.map((p) => [p.id, orientations(p)]));

export function transform(piece, rot, flipped) {
  let cells = piece.cells.map(([r, c]) => [r, c]);
  for (let i = 0; i < (rot % 4 + 4) % 4; i++) cells = rotate(cells);
  if (flipped) cells = flip(cells);
  return cells;
}
