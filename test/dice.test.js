import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DICE, rollDice, coordToCell } from '../src/engine/dice.js';

test('dice replicate the physical set: 7 dice, 62208 combinations', () => {
  assert.equal(DICE.length, 7);
  const combos = DICE.reduce((n, faces) => n * faces.length, 1);
  assert.equal(combos, 62208);
});

test('every die face is a valid in-board coordinate', () => {
  for (const faces of DICE) {
    for (const face of faces) {
      assert.match(face, /^[A-F][1-6]$/, face);
    }
  }
});

test('rolls yield 7 unique coordinates', () => {
  for (let i = 0; i < 500; i++) {
    const roll = rollDice();
    assert.equal(roll.length, 7);
    assert.equal(new Set(roll).size, 7);
  }
});

test('every die face set has no duplicate coordinates across dice coverage', () => {
  const all = DICE.flat();
  assert.equal(new Set(all).size, all.length);
});

test('coordToCell maps A1 to top-left and F6 to bottom-right', () => {
  assert.deepEqual(coordToCell('A1'), [0, 0]);
  assert.deepEqual(coordToCell('F6'), [5, 5]);
  assert.deepEqual(coordToCell('C4'), [2, 3]);
});
