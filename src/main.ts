// TestMaze entry point.
import { generateMaze, createRng } from './core/maze';
import { assignGates } from './core/gates';
import { runTests } from './core/runner';
import type { TestAdapter } from './core/runner';
import { drawGame } from './ui/renderer';
import type { RenderState } from './ui/renderer';
import { MovementController, directionFromKey, directionFromTap } from './ui/movement';
import { computeLayout } from './ui/renderer';

import { loadProgress, saveProgress, selectLevel, recordResult, unlockedLevels } from './core/levels';
import type { LevelProgress } from './core/levels';
import { computeScore, createTimer, LEVELS } from './core/score';
import { pathToEnd } from './core/gates';
import { canvasLabel, statusMessage, resolveReducedMotion, InputTracker, moveAnnouncement } from './ui/a11y';

const app = document.getElementById('app')!;
app.innerHTML = `
  <div class="tm-shell">
    <div class="tm-controls" role="group" aria-label="Game controls">
      <button id="tm-run" type="button">Run tests</button>
      <label class="tm-level">Level
        <select id="tm-level-select" aria-label="Select level"></select>
      </label>
      <button id="tm-next" type="button">Next level</button>
    </div>
    <canvas id="tm-canvas" width="800" height="600" role="img" aria-label="TestMaze maze canvas. Use arrow keys or WASD to move." tabindex="0"></canvas>
    <p id="tm-status" aria-live="polite"></p>
    <p id="tm-progress" class="tm-progress" aria-label="Saved progress"></p>
    <p id="tm-hint" class="tm-hint" hidden>Keyboard-only mode: use arrow keys or WASD.</p>
  </div>`;

const canvas = document.getElementById('tm-canvas') as HTMLCanvasElement;
const status = document.getElementById('tm-status')!;
const hint = document.getElementById('tm-hint')!;
const progressEl = document.getElementById('tm-progress')!;
const runBtn = document.getElementById('tm-run') as HTMLButtonElement;
const nextBtn = document.getElementById('tm-next') as HTMLButtonElement;
const levelSelect = document.getElementById('tm-level-select') as HTMLSelectElement;
const ctx = canvas.getContext('2d')!;

const reducedMotion = resolveReducedMotion(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
const inputTracker = new InputTracker();
const storage = typeof localStorage !== 'undefined' ? localStorage : null;

let progress: LevelProgress = loadProgress(storage);
let levelIndex = 0;
let level = selectLevel(0, progress);
let testIds: string[] = [];
let tests: TestAdapter[] = [];
let maze = generateMaze({ width: level.width, height: level.height, seed: level.seed });
let gates = assignGates(maze, testIds, level.seed);
let timer = createTimer();
let moves = 0;
let won = false;
let ctl = new MovementController(maze.start, reducedMotion);

const state: RenderState = {
  maze, gates, results: {}, player: maze.start, testIds, reducedMotion,
  levelName: level.name, timeMs: 0, score: 0, won: false,
};

function refreshProgress() {
  const unlocked = unlockedLevels(progress);
  const best = Object.values(progress.bestScores);
  const bestTotal = best.reduce((a, b) => a + b, 0);
  progressEl.textContent = `Progress: ${progress.completed.length}/${LEVELS.length} levels complete · ${unlocked.length}/${LEVELS.length} unlocked · best total ${bestTotal}`;
  // Rebuild level select options
  levelSelect.innerHTML = '';
  LEVELS.forEach((lv, i) => {
    const opt = document.createElement('option');
    opt.value = String(i);
    const locked = i >= progress.unlocked;
    const bestScore = progress.bestScores[lv.id];
    opt.textContent = `${i + 1}. ${lv.name}${locked ? ' (locked)' : ''}${bestScore !== undefined ? ` — best ${bestScore}` : ''}`;
    opt.disabled = locked;
    levelSelect.appendChild(opt);
  });
  levelSelect.value = String(levelIndex);
  nextBtn.disabled = levelIndex + 1 >= progress.unlocked || levelIndex + 1 >= LEVELS.length;
}

function refreshA11y() {
  hint.hidden = !inputTracker.isKeyboardOnly();
  canvas.setAttribute('aria-label', canvasLabel({ maze, gates, results: state.results, testIds, player: ctl.player, levelName: level.name, won }));
  status.textContent = statusMessage({ maze, gates, results: state.results, testIds, player: ctl.player, levelName: level.name, won });
}

function render() {
  state.maze = maze;
  state.gates = gates;
  state.testIds = testIds;
  state.levelName = level.name;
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
    progress = recordResult(progress, levelIndex, currentScore(), true);
    saveProgress(storage, progress);
    refreshProgress();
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
  runBtn.disabled = true;
  try {
    const { results } = await runTests(tests, { delayMs: 120 });
    state.results = results;
    render();
    const passed = testIds.filter((id) => results[id]).length;
    status.textContent = `Tests: ${passed}/${testIds.length} passing`;
    checkWin();
  } finally {
    runBtn.disabled = false;
  }
}

function setupLevel(index: number) {
  levelIndex = index;
  level = selectLevel(index, progress);
  testIds = ['parse-input', 'validate-maze', 'gate-binding', 'scoring', 'movement', 'render'].slice(0, level.gateCount);
  // Deterministic demo outcomes: seeded per level, stable across reruns.
  const rng = createRng(level.seed * 7919 + 13);
  const outcomes = testIds.map((_, i) => (i < 2 ? true : rng() > 0.35));
  tests = testIds.map((name, i) => ({
    name,
    run: () => outcomes[i],
  }));
  maze = generateMaze({ width: level.width, height: level.height, seed: level.seed });
  gates = assignGates(maze, testIds, level.seed);
  timer = createTimer();
  moves = 0;
  won = false;
  ctl = new MovementController(maze.start, reducedMotion);
  state.maze = maze;
  state.gates = gates;
  state.testIds = testIds;
  state.levelName = level.name;
  state.results = {};
  state.player = maze.start;
  state.won = false;
  state.timeMs = 0;
  state.score = 0;
  state.playerAnim = undefined;
  refreshProgress();
  render();
  void run();
}

runBtn.addEventListener('click', () => {
  inputTracker.record('pointer');
  void run();
});

levelSelect.addEventListener('change', () => {
  const idx = Number(levelSelect.value);
  if (Number.isInteger(idx) && idx >= 0 && idx < progress.unlocked) setupLevel(idx);
});

nextBtn.addEventListener('click', () => {
  inputTracker.record('pointer');
  if (levelIndex + 1 < progress.unlocked && levelIndex + 1 < LEVELS.length) setupLevel(levelIndex + 1);
});

window.addEventListener('resize', () => {
  const w = Math.min(window.innerWidth - 16, 960);
  canvas.width = w;
  canvas.height = Math.floor(w * 0.75);
  render();
});

setupLevel(0);
