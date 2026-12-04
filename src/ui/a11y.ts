// Accessibility helpers. DOM-free: everything here is a pure function or a
// small state machine so it can be unit-tested headlessly.
import type { Maze, Point } from '../core/maze';
import type { Gate, TestResults } from '../core/gates';
import { passRate } from '../core/runner';

export interface A11yState {
  maze: Maze;
  gates: Gate[];
  results: TestResults;
  testIds: string[];
  player: Point;
  levelName?: string;
  won?: boolean;
}

/** Human-readable summary of the maze for screen readers. */
export function describeMaze(state: A11yState): string {
  const { maze, testIds, results } = state;
  const passed = testIds.filter((id) => results[id] === true).length;
  const rate = Math.round(passRate(results, testIds) * 100);
  const parts = [
    `TestMaze${state.levelName ? `, level ${state.levelName}` : ''}`,
    `${maze.width} by ${maze.height} maze`,
    `${testIds.length} tests, ${passed} passing (${rate}%)`,
  ];
  if (state.won) parts.push('You win');
  return parts.join('. ');
}

/** ARIA label for the canvas element. */
export function canvasLabel(state: A11yState): string {
  return `${describeMaze(state)}. Use arrow keys or WASD to move.`;
}

/** ARIA label for the player position. */
export function playerLabel(player: Point, maze: Maze): string {
  return `Player at column ${player.x + 1}, row ${player.y + 1} of ${maze.width} by ${maze.height}`;
}

/** Status line text for the aria-live region. */
export function statusMessage(state: A11yState): string {
  const { testIds, results, won } = state;
  const passed = testIds.filter((id) => results[id] === true).length;
  if (won) return `You win! All tests passing: ${passed}/${testIds.length}`;
  return `Tests: ${passed}/${testIds.length} passing`;
}

/** Resolve reduced-motion preference from a matchMedia-like result. */
export function resolveReducedMotion(matches: boolean | undefined | null): boolean {
  return matches === true;
}

/**
 * Tracks the last input device. Keyboard-only mode is on when the last
 * input was a key press (and no pointer/touch input has occurred since).
 */
export class InputTracker {
  private last: 'keyboard' | 'pointer' | null = null;

  record(kind: 'keyboard' | 'pointer'): void {
    this.last = kind;
  }

  isKeyboardOnly(): boolean {
    return this.last === 'keyboard';
  }

  reset(): void {
    this.last = null;
  }
}

/** Announcement for a move, for the live region. */
export function moveAnnouncement(player: Point, _maze: Maze, blocked: boolean): string {
  if (blocked) return 'Blocked';
  return `Moved to column ${player.x + 1}, row ${player.y + 1}`;
}
