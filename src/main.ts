// TestMaze entry point.
import { generateMaze } from './core/maze';
import { assignGates } from './core/gates';
import { runTests } from './core/runner';
import type { TestAdapter } from './core/runner';
import { drawGame } from './ui/renderer';
import type { RenderState } from './ui/renderer';

const app = document.getElementById('app')!;
app.innerHTML = `
  <div class="tm-shell">
    <canvas id="tm-canvas" width="800" height="600" role="img" aria-label="TestMaze maze canvas"></canvas>
    <p id="tm-status" aria-live="polite"></p>
  </div>`;

const canvas = document.getElementById('tm-canvas') as HTMLCanvasElement;
const status = document.getElementById('tm-status')!;
const ctx = canvas.getContext('2d')!;

const testIds = ['parse-input', 'validate-maze', 'gate-binding', 'scoring'];
const tests: TestAdapter[] = testIds.map((name, i) => ({
  name,
  run: () => Math.random() > 0.35 || i < 2, // deterministic-ish demo; real tests injected via plugin API
}));

const maze = generateMaze({ width: 12, height: 12, seed: 42 });
const gates = assignGates(maze, testIds, 42);

const state: RenderState = {
  maze, gates, results: {}, player: maze.start, testIds,
};

function render() {
  drawGame(ctx, state, canvas.width, canvas.height);
}

async function run() {
  status.textContent = 'Running tests…';
  const { results } = await runTests(tests, { delayMs: 120 });
  state.results = results;
  render();
  const passed = testIds.filter((id) => results[id]).length;
  status.textContent = `Tests: ${passed}/${testIds.length} passing`;
}

render();
void run();

window.addEventListener('resize', () => {
  const w = Math.min(window.innerWidth - 16, 960);
  canvas.width = w;
  canvas.height = Math.floor(w * 0.75);
  render();
});
