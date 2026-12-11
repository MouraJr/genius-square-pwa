import { PIECES, ORIENTATIONS } from './pieces.js';

const SIZE = 6;
const CELL_COUNT = SIZE * SIZE;

function buildPlacements() {
  const byPiece = new Map();
  for (const piece of PIECES) {
    const list = [];
    for (const orient of ORIENTATIONS.get(piece.id)) {
      for (let p = 0; p < orient.length; p++) {
        const off = [];
        for (const [r, c] of orient) {
          off.push(r - orient[p][0], c - orient[p][1]);
        }
        list.push({ n: orient.length, off: Int8Array.from(off) });
      }
    }
    byPiece.set(piece.id, list);
  }
  return byPiece;
}

const PLACEMENTS = buildPlacements();

export function verifySolution(blockers, placements) {
  const expected = CELL_COUNT - blockers.length;
  const covered = new Set();
  const pieceIds = new Set();
  for (const { piece, cells } of placements) {
    if (pieceIds.has(piece.id)) return false;
    pieceIds.add(piece.id);
    for (const cell of cells) {
      const k = cell.join(',');
      if (covered.has(k)) return false;
      covered.add(k);
    }
  }
  const blockedKeys = new Set(blockers.map(([r, c]) => `${r},${c}`));
  if (covered.size !== expected) return false;
  for (const k of covered) {
    const [r, c] = k.split(',').map(Number);
    if (r < 0 || r >= SIZE || c < 0 || c >= SIZE || blockedKeys.has(k)) return false;
  }
  return true;
}

export function solve(blockers, { rng = null, fixed = [] } = {}) {
  const blocked = new Uint8Array(CELL_COUNT);
  for (const [r, c] of blockers) {
    if (r < 0 || r >= SIZE || c < 0 || c >= SIZE) return null;
    blocked[r * SIZE + c] = 1;
  }

  const used = new Set();
  for (const { piece, cells } of fixed) {
    used.add(piece.id);
    for (const [r, c] of cells) blocked[r * SIZE + c] = 1;
  }
  const placed = [];
  const order = rng ? [...PIECES].sort(() => rng() - 0.5) : PIECES;

  function attempt(piece, entry, first, r0, c0, touched) {
    let count = 0;
    for (let i = 0; i < entry.n; i++) {
      const r = r0 + entry.off[2 * i];
      const c = c0 + entry.off[2 * i + 1];
      if (r < 0 || r >= SIZE || c < 0 || c >= SIZE) return false;
      const k = r * SIZE + c;
      if (blocked[k]) return false;
      touched[count++] = k;
    }
    for (let i = 0; i < count; i++) blocked[touched[i]] = 1;
    used.add(piece.id);
    placed.push({ piece, r0, c0, entry });
    if (recurse(first + 1, touched)) return true;
    placed.pop();
    used.delete(piece.id);
    for (let i = 0; i < count; i++) blocked[touched[i]] = 0;
    return false;
  }

  function recurse(start, touched) {
    let first = -1;
    for (let i = start; i < CELL_COUNT; i++) {
      if (!blocked[i]) {
        first = i;
        break;
      }
    }
    if (first === -1) return true;
    const r0 = (first / SIZE) | 0;
    const c0 = first % SIZE;
    const mine = new Uint8Array(CELL_COUNT);

    for (const piece of order) {
      if (used.has(piece.id)) continue;
      for (const entry of PLACEMENTS.get(piece.id)) {
        if (attempt(piece, entry, first, r0, c0, mine)) return true;
      }
    }
    return false;
  }

  if (!recurse(0, null)) return null;
  return placed.map(({ piece, r0, c0, entry }) => {
    const cells = [];
    for (let i = 0; i < entry.n; i++) {
      cells.push([r0 + entry.off[2 * i], c0 + entry.off[2 * i + 1]]);
    }
    return { piece, cells };
  });
}
