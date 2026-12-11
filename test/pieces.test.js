import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PIECES, ORIENTATIONS, orientations, transform } from '../src/engine/pieces.js';

test('there are 9 pieces covering 29 cells', () => {
  assert.equal(PIECES.length, 9);
  assert.equal(PIECES.reduce((n, p) => n + p.cells.length, 0), 29);
  assert.deepEqual(PIECES.map((p) => p.cells.length).sort(), [1, 2, 3, 3, 4, 4, 4, 4, 4]);
});

test('piece ids are unique', () => {
  assert.equal(new Set(PIECES.map((p) => p.id)).size, 9);
});

test('orientation counts match free polyomino symmetry', () => {
  const expected = {
    single: 1,
    domino: 2,
    bar3: 2,
    corner3: 4,
    square4: 1,
    bar4: 2,
    tee4: 4,
    el4: 8,
    ess4: 4,
  };
  for (const piece of PIECES) {
    assert.equal(ORIENTATIONS.get(piece.id).length, expected[piece.id], piece.id);
  }
});

test('orientations are normalized and unique', () => {
  for (const piece of PIECES) {
    const orients = orientations(piece);
    const keys = new Set(orients.map((cells) => JSON.stringify(cells)));
    assert.equal(keys.size, orients.length, piece.id);
    for (const cells of orients) {
      assert.equal(Math.min(...cells.map(([r]) => r)), 0, piece.id);
      assert.equal(Math.min(...cells.map(([, c]) => c)), 0, piece.id);
      assert.equal(cells.length, piece.cells.length, piece.id);
    }
  }
});

test('transform stays within rotation/flip group', () => {
  const piece = PIECES.find((p) => p.id === 'el4');
  for (let rot = 0; rot < 4; rot++) {
    for (const flipped of [false, true]) {
      const cells = transform(piece, rot, flipped);
      const known = ORIENTATIONS.get(piece.id).some((o) => JSON.stringify(o) === JSON.stringify(cells));
      assert.ok(known, `rot=${rot} flipped=${flipped}`);
    }
  }
});
