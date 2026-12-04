# TestMaze

A browser maze where every corridor is a test: failing tests block the path, passing tests open it — so the maze is literally a live test suite.

![TestMaze desktop](docs/screenshots/desktop.png)

![TestMaze mobile](docs/screenshots/mobile.png)

## Why TestMaze?

Generic mazes make movement the only mechanic; TestMaze makes your tests the gate.

| Alternative | What it does | What TestMaze adds |
| --- | --- | --- |
| Generic mazes (Dobiasd/Maze, random-maze-generator) | Movement-only traversal | Corridors are bound to named tests — pass/fail opens or blocks the path |
| Micromouse simulators (mackorone/mms) | Robot/algorithm focus | Tests are the gate that opens corridors, not just a simulation |
| CodeMazeGuides-style runnable repos | Tests exist but aren't playable | Tests are playable: rerun the suite and watch walls open/close live |
| Canvas-only generators | One-shot render | Persistent test state, scoring, levels, and a plugin boundary |

## Features

- Procedurally generated maze on canvas, with start/end and test-gate corridors
- Each gate bound to a named test: failing = blocked wall, passing = open path
- Live in-browser test runner: run/rerun tests and watch walls open/close in real time
- Levels with increasing gate counts and seeded layouts for reproducibility
- Score/timer plus a pass-rate HUD showing which tests are green
- Keyboard and touch/click movement with smooth cell-to-cell animation
- DOM-free core (`src/core`) for reuse
- Plugin API: register custom tests, gates, themes, and levels from outside the UI
- Accessible: ARIA labels, keyboard-only play, reduced-motion mode

## Install & run

```bash
npm install
npm run dev      # start the dev server (Vite)
npm run build    # type-check + production build
npm run preview  # serve the production build
```

Open the printed local URL to play.

## Tests

```bash
npm test                              # full Vitest suite
npx vitest run src/core/maze.test.ts  # single file
npm run build                         # tsc --noEmit && vite build
```

## How to play

- Move with **arrow keys / WASD**, or **click/tap** a cell.
- Corridors guarded by a **gate** are blocked while the bound test fails and open when it passes.
- Press **Run tests** (or rerun) to re-evaluate the suite and watch walls open/close live.
- Reach the end cell with an open path to win. Score, timer, pass-rate and level progress are shown in the HUD and persisted in `localStorage`.

## Controls & accessibility

- Keyboard-only play: arrow keys / WASD; a hint appears when keyboard input is detected.
- Canvas has an ARIA label; status updates are announced via an `aria-live` region.
- Respects `prefers-reduced-motion` (instant movement, no animation).

## Project layout

- `src/core/` — DOM-free logic: maze generation (`maze.ts`), gates (`gates.ts`), test runner (`runner.ts`), scoring/levels (`score.ts`), progress (`levels.ts`).
- `src/ui/` — canvas renderer (`renderer.ts`), movement/animation (`movement.ts`), accessibility helpers (`a11y.ts`).
- `src/plugin.ts` — plugin API (`createGame`).
- `src/main.ts` — browser entry point.

## Plugin integration

The core is DOM-free and importable from any host (npm package, browser extension, VS Code-style extension).

```ts
import { createGame } from './src/plugin';

const game = createGame({
  seed: 42,
  levelIndex: 0,                 // or pass a custom `level`
  tests: [
    { name: 'math.add', run: () => 1 + 1 === 2 },
    { name: 'async.fetch', run: async () => true },
  ],
  theme: { wall: '#334155' },    // merged over the default theme
});

await game.run();                 // run the suite; gates open/close
game.move('right');               // gate-aware move
game.score();                     // current score
game.pathOpen();                  // end reachable?
game.isWon();                     // reached end with open path?
```

### Test adapter interface

```ts
interface TestAdapter {
  name: string;
  run(): Promise<boolean> | boolean;
}
```

Errors thrown by `run()` are treated as failures, never thrown.

### Custom gates, maze, level, theme

- `gates`: prebuilt `Gate[]` (overrides seeded assignment).
- `maze`: prebuilt `Maze` (overrides generation).
- `level`: custom `Level` (overrides built-in level selection).
- `theme`: partial `Theme` merged over `defaultTheme`.
- `seed`: controls maze generation and gate assignment for reproducibility.

## Levels & progress

Built-in levels increase gate counts with seeded layouts. Progress (best scores, completion, unlocked levels) is stored via `src/core/levels.ts` using an injectable `StorageLike` (defaults to `localStorage`).

## License

MIT
