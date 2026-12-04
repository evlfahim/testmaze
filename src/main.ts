// TestMaze entry point.
import { generateMaze } from './core/maze';
import { assignGates } from './core/gates';
import { runTests } from './core/runner';
import type { TestAdapter } from './core/runner';
import { drawGame } from './ui/renderer';
import type { RenderState } from './ui/renderer';
import { MovementController, directionFromKey, directionFromTap } from './ui/movement';
import { computeLayout } from './ui/renderer';

const app = document.getElementById('app')!;
app.innerHTML = `
  <div class="tm-shell">
    <canvas id="tm-canvas" width="800" height="600" role="img" aria-label="TestMaze maze canvas. Use arrow keys or WASD to move." tabindex="0"></canvas>
    <p id="tm-status" aria-live="polite"></p>
  </div>`;

const canvas = document.getElementById('tm-canvas') as HTMLCanvasElement;
const status = document.getElementById('tm-status')!;
const ctx = canvas.getContext('2d')!;

const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

const testIds = ['parse-input', 'validate-maze', 'gate-binding', 'scoring'];
const tests: TestAdapter[] = testIds.map((name, i) => ({
  name,
  run: () => Math.random() > 0.35 || i < 2,
}));

const maze = generateMaze({ width: 12, height: 12, seed: 42 });
const gates = assignGates(maze, testIds, 42);

const ctl = new MovementController(maze.start, reducedMotion);

const state: RenderState = {
  maze, gates, results: {}, player: maze.start, testIds, reducedMotion,
};

function render() {
  state.player = ctl.player;
  state.playerAnim = ctl.anim ? { from: ctl.anim.from, to: ctl.anim.to, t: ctl.anim.t } : undefined;
  drawGame(ctx, state, canvas.width, canvas.height);
}

let last = performance.now();
function loop(now: number) {
  const dt = now - last;
  last = now;
  if (ctl.tick(dt)) render();
  else if (ctl.anim) render();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

function doMove(dir: Parameters<typeof ctl.move>[3]) {
  if (ctl.move(maze, gates, state.results, dir)) render();
}

window.addEventListener('keydown', (e) => {
  const dir = directionFromKey(e.key);
  if (dir) {
    e.preventDefault();
    doMove(dir);
  }
});

canvas.addEventListener('pointerdown', (e) => {
  const rect = canvas.getBoundingClientRect();
  const l = computeLayout(maze, canvas.width, canvas.height);
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const tap = { x: (e.clientX - rect.left) * scaleX, y: (e.clientY - rect.top) * scaleY };
  const pos = ctl.position();
  const playerScreen = {
    x: l.originX + (pos.x + 0.5) * l.cell,
    y: l.originY + (pos.y + 0.5) * l.cell,
  };
  const dir = directionFromTap(tap, playerScreen, l.cell * 0.25);
  if (dir) doMove(dir);
});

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
