// Plugin API for TestMaze. DOM-free: import this to build a game from
// custom tests, gates, themes, and levels without touching the UI.
import { generateMaze } from './core/maze';
import type { Maze, Point, Direction } from './core/maze';
import { assignGates, pathToEnd } from './core/gates';
import type { Gate, TestResults } from './core/gates';
import { runTests } from './core/runner';
import type { TestAdapter } from './core/runner';
import { getLevel, computeScore, createTimer } from './core/score';
import type { Level } from './core/score';
import { tryMove } from './ui/movement';
import { defaultTheme } from './ui/renderer';
import type { Theme } from './ui/renderer';

export interface GameOptions {
  /** Custom tests to bind to gates. */
  tests?: TestAdapter[];
  /** Seed for maze generation and gate assignment. */
  seed?: number;
  /** Theme override (merged over the default theme). */
  theme?: Partial<Theme>;
  /** Custom level definition (overrides built-in level selection). */
  level?: Level;
  /** Index into the built-in level list (default 0). */
  levelIndex?: number;
  /** Custom gates (overrides seeded assignment). */
  gates?: Gate[];
  /** Prebuilt maze (overrides generation). */
  maze?: Maze;
  /** Delay per test in ms when running (default 0). */
  delayMs?: number;
  /** Clock used for the timer (defaults to Date.now). Inject for deterministic tests. */
  clock?: () => number;
}

export interface Game {
  maze: Maze;
  gates: Gate[];
  tests: TestAdapter[];
  level: Level;
  theme: Theme;
  results: TestResults;
  player: Point;
  moves: number;
  won: boolean;
  /** Run the test suite; updates results and returns them. */
  run(): Promise<TestResults>;
  /** Attempt a move; returns true if the player moved. */
  move(dir: Direction): boolean;
  /** Current score. */
  score(): number;
  /** Whether the end cell is reachable with current results. */
  pathOpen(): boolean;
  /** Whether the player has reached the end with an open path. */
  isWon(): boolean;
}

export function createGame(options: GameOptions = {}): Game {
  const level = options.level ?? getLevel(options.levelIndex ?? 0);
  const seed = options.seed ?? level.seed;
  const maze = options.maze ?? generateMaze({ width: level.width, height: level.height, seed });
  const tests = options.tests ?? [];
  const testIds = tests.map((t) => t.name);
  const gates = options.gates ?? assignGates(maze, testIds, seed);
  const theme: Theme = { ...defaultTheme, ...(options.theme ?? {}) };
  const timer = createTimer(options.clock);

  const state = {
    results: {} as TestResults,
    player: { ...maze.start },
    moves: 0,
    won: false,
  };

  const game: Game = {
    maze,
    gates,
    tests,
    level,
    theme,
    get results() { return state.results; },
    get player() { return state.player; },
    get moves() { return state.moves; },
    get won() { return state.won; },
    async run() {
      const { results } = await runTests(tests, { delayMs: options.delayMs ?? 0 });
      state.results = results;
      if (!timer.running && state.moves === 0) timer.start();
      return results;
    },
    move(dir) {
      const next = tryMove(maze, gates, state.results, state.player, dir);
      if (!next) return false;
      state.player = next;
      state.moves++;
      if (!timer.running && state.moves === 1) timer.start();
      if (next.x === maze.end.x && next.y === maze.end.y && pathToEnd(maze, gates, state.results)) {
        state.won = true;
        timer.stop();
      }
      return true;
    },
    score() {
      const passed = testIds.filter((id) => state.results[id]).length;
      const passRate = testIds.length ? passed / testIds.length : 1;
      return computeScore({
        moves: state.moves,
        timeMs: timer.elapsed(),
        passRate,
        won: state.won,
        parTimeMs: level.parTimeMs,
      });
    },
    pathOpen() {
      return pathToEnd(maze, gates, state.results);
    },
    isWon() {
      return state.won;
    },
  };

  return game;
}

export type { TestAdapter, Gate, Level, Theme, Maze, Point, Direction, TestResults };
