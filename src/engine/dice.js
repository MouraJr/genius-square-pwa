export const DICE = [
  ['A1', 'C1', 'D1', 'D2', 'E2', 'F3'],
  ['A2', 'B2', 'C2', 'A3', 'B1', 'B3'],
  ['C3', 'D3', 'E3', 'B4', 'C4', 'D4'],
  ['E1', 'F2', 'B6', 'A5'],
  ['A4', 'B5', 'C6', 'C5', 'D6', 'F6'],
  ['E4', 'F4', 'E5', 'F5', 'D5', 'E6'],
  ['F1', 'A6'],
];

export function rollDice(rng = Math.random) {
  const coords = DICE.map((faces) => faces[Math.floor(rng() * faces.length)]);
  if (new Set(coords).size !== coords.length) return rollDice(rng);
  return coords;
}

export function coordToCell(coord) {
  return [coord.charCodeAt(0) - 65, Number(coord[1]) - 1];
}
