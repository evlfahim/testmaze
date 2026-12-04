# TestMaze

> A browser maze where every corridor is a test: failing tests block the path, passing tests open it, so the maze is literally a live test suite.

Task: TestMaze: browser maze where failing tests block paths and passing tests open them; better than generic mazes by making tests the mechanic #game #web _(idea from Jarvis)_

## Why it is better than what exists
- Generic mazes (Dobiasd/Maze, random-maze-generator): movement is the only mechanic, with no link between code and the path
- Micromouse simulators (mackorone/mms): robot/algorithm focus, but tests are not the gate that opens corridors
- CodeMazeGuides-style runnable-solution repos: tests exist but are not playable; TestMaze turns pass/fail into traversal
- Canvas-only generators: no persistent test state, scoring, or plugin boundary

## Features
- Procedurally generated maze rendered on canvas with start/end and test-gate corridors
- Each gate is bound to a named test; failing tests render as blocked walls, passing tests as open paths
- Live test runner: run/rerun tests in-browser and watch walls open/close in real time
- Levels with increasing gate counts and seeded layouts for reproducibility
- Score/timer plus a pass-rate HUD showing which tests are green
- Keyboard and touch/click movement with smooth cell-to-cell animation
- Core logic (maze model, gates, movement, scoring) kept DOM-free for reuse
- Plugin API: register custom tests, gates, themes, and levels from outside the UI
- Accessible fallback: ARIA labels, keyboard-only play, reduced-motion mode

## Stack
TypeScript + Vite + Vitest (local, no paid services); canvas rendering; plain web app with a DOM-free core

## Becoming a plugin
Core lives in src/core (maze generation, gate rules, movement, scoring) with zero DOM imports; UI in src/ui consumes it. Expose a plugin entry (e.g. src/plugin.ts) exporting createGame({ tests, seed, theme }) and a test adapter interface ({ name, run(): Promise<boolean> | boolean }); wrap as an npm package or browser extension/VS Code-style extension by importing the same core and injecting custom tests/levels.

## Steps
- [x] 1. Set up project: npm init, install typescript/vite/vitest, add tsconfig and vitest config; verify with `npm test`
- [x] 2. Add core maze model and seeded generator in src/core; verify with `npx vitest run src/core/maze.test.ts`
- [x] 3. Add gate/test-binding model: corridors reference test ids; verify with `npx vitest run src/core/gates.test.ts`
- [x] 4. Implement in-browser test runner adapter and gate state machine (fail=blocked, pass=open); verify with `npx vitest run src/core/runner.test.ts`
- [x] 5. Build canvas renderer for maze, gates, player, and HUD; verify with `npm run build` and a headless smoke check
- [x] 6. Add keyboard/touch movement and cell-to-cell animation; verify with `npx vitest run src/ui/movement.test.ts`
- [x] 7. Add levels, scoring, timer, and pass-rate HUD; verify with `npx vitest run src/core/score.test.ts`
- [x] 8. Add seeded level selection and localStorage progress; verify with `npx vitest run src/core/levels.test.ts`
- [x] 9. Add plugin API (createGame, test adapter, custom gates/themes/levels); verify with `npx vitest run src/plugin.test.ts`
- [x] 10. Add accessibility pass: ARIA labels, keyboard-only mode, reduced-motion; verify with `npx vitest run src/ui/a11y.test.ts`
- [x] 11. Add README with run instructions, test commands, and plugin integration guide; verify with `npm run build && npm test`
- [x] 12. Add a run/rerun tests button and level-select/advance UI in main.ts, and display saved progress in the HUD.
- [ ] 13. Fix the plugin timer so elapsed time is measured from start() (or inject a clock) and report real timeMs in score().
- [ ] 14. Make demo test outcomes seeded/deterministic and replace the placeholder smoke test with a real headless check of the built app.
- [ ] 15. Add a preview script and fix the npm install arborist crash so fresh installs work.
