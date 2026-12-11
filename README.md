# Genius Square PWA

The Genius Square dice-and-pieces puzzle as an installable, offline-capable Progressive Web App.

## The game

A 6×6 board starts with 7 blockers, placed by rolling the same 7 dice as the physical game (62,208 combinations — all solvable). Fill the 29 remaining cells with the 9 pieces (one single, one domino, two trominoes, five tetrominoes). Pieces can be rotated (R) and flipped (F).

## Features

- Real dice: blocker rolls use the physical game's exact dice face mapping
- Drag-and-drop placement with ghost preview (mouse, touch, and pen via pointer events), or tap a piece then tap a cell
- Rotate / flip / undo, per-move pickup by tapping a placed piece
- Hint (solves the current position) and auto-solve with animation
- Timer, win detection, and local best-time stats
- Fully offline: service-worker precache, no build step, no dependencies, no backend

## Run locally

```sh
npm start        # serves at http://localhost:8080
```

(Any static file server works; a server is only needed so the service worker can register.)

## Test

```sh
npm test         # Node's built-in test runner, zero dependencies
```

The suite verifies piece/orientation invariants, the dice mapping (62,208 combinations), that **every** dice combination is solvable, and solver correctness on 200 random rolls plus a parity-impossible board.

## Deployment

GitHub Pages deploys automatically from `main` via [.github/workflows/deploy.yml](.github/workflows/deploy.yml) (tests run first). Pages must be set to "GitHub Actions" as its source, which the workflow enables.

## Project layout

```
index.html            app shell
styles.css            dark responsive theme
manifest.webmanifest  PWA manifest
sw.js                 service worker (precached app shell)
icons/                generated PNG icons (npm run icons)
serve.mjs             dependency-free local dev server
src/engine/           pieces, dice, solver (pure ESM, no DOM)
src/main.js           UI and game state
test/                 node:test suites
tools/                icon generator (raw PNG encoder, zlib only)
```

The Genius Square is by The Happy Puzzle Company; this is a fan implementation for personal use.
