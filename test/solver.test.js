import { test } from 'node:test';
import assert from 'node:assert/strict';
import { solve, verifySolution } from '../src/engine/solver.js';
import { rollDice, coordToCell, DICE } from '../src/engine/dice.js';

function fromCoords(coords) {
  return coords.map(coordToCell);
}

test('solves a fixed dice roll board', () => {
  const blockers = fromCoords(['A1', 'A2', 'C3', 'E1', 'A4', 'E4', 'F1']);
  const solution = solve(blockers);
  assert.ok(solution);
  assert.ok(verifySolution(blockers, solution));
});

test('solves and verifies 200 real dice rolls', () => {
  for (let i = 0; i < 200; i++) {
    const blockers = fromCoords(rollDice());
    const solution = solve(blockers);
    assert.ok(solution, `unsolvable roll: ${blockers}`);
    assert.ok(verifySolution(blockers, solution));
  }
});

test('finds a solution for every one of the 62208 dice combinations', () => {
  const [d1, d2, d3, d4, d5, d6, d7] = DICE;
  let count = 0;
  for (const f1 of d1) {
    for (const f2 of d2) {
      for (const f3 of d3) {
        for (const f4 of d4) {
          for (const f5 of d5) {
            for (const f6 of d6) {
              for (const f7 of d7) {
                const blockers = fromCoords([f1, f2, f3, f4, f5, f6, f7]);
                const solution = solve(blockers);
                if (!solution) {
                  assert.fail(`unsolvable combination: ${f1} ${f2} ${f3} ${f4} ${f5} ${f6} ${f7}`);
                }
                assert.ok(verifySolution(blockers, solution));
                count++;
              }
            }
          }
        }
      }
    }
  }
  assert.equal(count, 62208);
});

test('detects a parity-impossible board', () => {
  const blockers = fromCoords(['A1', 'A3', 'A5', 'C1', 'C3', 'C5', 'E1']);
  assert.equal(solve(blockers), null);
});
