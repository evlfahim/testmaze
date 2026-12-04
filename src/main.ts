// TestMaze entry point.
import { generateMaze } from './core/maze';
import { assignGates } from './core/gates';
import { runTests } from './core/runner';
import type { TestAdapter } from './core/runner';
import { drawGame } from './ui/renderer';
import type { RenderState } from './ui/renderer';
import { MovementController, directionFromKey, directionFromTap } from './ui/movement';
import { computeLayout } from './ui/renderer';

import { loadProgress, saveProgress, selectLevel, recordResult } from './core/levels';
import { computeScore, createTimer } from './core/score';
import { pathToEnd } from './core/gates';
import { canvasLabel, statusMessage, resolveReducedMotion, InputTracker, moveAnnouncement } from './ui/a11y';

const app = document.getElementById('app')!;
app.innerHTML = `
  <div class="tm-shell">
    <canvas id="tm-canvas" width="800" height="600" role="img" aria-label="TestMaze maze canvas. Use arrow keys or WASD to move." tabindex="0"></canvas>
    <p id="tm-status" aria-live="polite"></p>
    <p id="tm-hint" class="tm-hint" hidden>Keyboard-only mode: use arrow keys or WASD.</p>
  </div>`;

const canvas = document.getElementById('tm-canvas') as HTMLCanvasElement;
const status = document.getElementById('tm-status')!;
const hint = document.getElementById('tm-hint')!;
const ctx = canvas.getContext('2d')!;

const reducedMotion = resolveReducedMotion(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
const inputTracker = new InputTracker();

const progress = loadProgress(typeof localStorage !== 'undefined' ? localStorage : null);
const level = selectLevel(0, progress);
const testIds = ['parse-input', 'validate-maze', 'gate-binding', 'scoring'].slice(0, level.gateCount);
const tests: TestAdapter[] = testIds.map((name, i) => ({
  name,
  run: () => Math.random() > 0.35 || i < 2,
}));

const maze = generateMaze({ width: level.width, height: level.height, seed: level.seed });
const gates = assignGates(maze, testIds, level.seed);
const timer = createTimer();
let moves = 0;
let won = false;

const ctl = new MovementController(maze.start, reducedMotion);

const state: RenderState = {
  maze, gates, results: {}, player: maze.start, testIds, reducedMotion,
  levelName: level.name, timeMs: 0, score: 0, won: false,
};

function refreshA11y() {
  hint.hidden = !inputTracker.isKeyboardOnly();
  canvas.setAttribute('aria-label', canvasLabel({ maze, gates, results: state.results, testIds, player: ctl.player, levelName: level.name, won }));
  status.textContent = statusMessage({ maze, gates, results: state.results, testIds, player: ctl.player, levelName: level.name, won });
}

function render() {
  state.player = ctl.player;
  state.timeMs = timer.elapsed(performance.now());
  state.score = currentScore();
  state.won = won;
  state.playerAnim = ctl.anim ? { from: ctl.anim.from, to: ctl.anim.to, t: ctl.anim.t } : undefined;
  drawGame(ctx, state, canvas.width, canvas.height);
  refreshA11y();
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
  const before = { ...ctl.player };
  const ok = ctl.move(maze, gates, state.results, dir);
  status.textContent = moveAnnouncement(ok ? ctl.player : before, maze, !ok);
  if (ok) {
    moves++;
    if (!timer.running && moves === 1) timer.start(performance.now());
    checkWin();
    render();
  }
}

function checkWin() {
  if (!won && ctl.player.x === maze.end.x && ctl.player.y === maze.end.y && pathToEnd(maze, gates, state.results)) {
    won = true;
    timer.stop(performance.now());
    status.textContent = `You win! Score ${currentScore()}`;
    const next = recordResult(progress, 0, currentScore(), true);
    saveProgress(typeof localStorage !== 'undefined' ? localStorage : null, next);
  }
}

function currentScore() {
  const passed = testIds.filter((id) => state.results[id]).length;
  return computeScore({ moves, timeMs: timer.elapsed(performance.now()), passRate: testIds.length ? passed / testIds.length : 1, won, parTimeMs: level.parTimeMs });
}

window.addEventListener('keydown', (e) => {
  const dir = directionFromKey(e.key);
  if (dir) {
    e.preventDefault();
    inputTracker.record('keyboard');
    doMove(dir);
  }
});

canvas.addEventListener('pointerdown', (e) => {
  inputTracker.record('pointer');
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
  checkWin();
}

render();
void run();

window.addEventListener('resize', () => {
  const w = Math.min(window.innerWidth - 16, 960);
  canvas.width = w;
  canvas.height = Math.floor(w * 0.75);
  render();
});
