import { describe, it, expect } from 'vitest';
import { generateMaze } from '../core/maze';
import { assignGates } from '../core/gates';
import {
  describeMaze, canvasLabel, playerLabel, statusMessage,
  resolveReducedMotion, InputTracker, moveAnnouncement,
} from './a11y';

const maze = generateMaze({ width: 6, height: 6, seed: 1 });
const testIds = ['a', 'b', 'c'];
const gates = assignGates(maze, testIds, 1);

describe('a11y', () => {
  it('describes the maze', () => {
    const s = describeMaze({ maze, gates, results: { a: true, b: false, c: true }, testIds, player: maze.start, levelName: 'L1' });
    expect(s).toContain('L1');
    expect(s).toContain('6 by 6');
    expect(s).toContain('2 passing');
  });

  it('builds canvas label with instructions', () => {
    const label = canvasLabel({ maze, gates, results: {}, testIds, player: maze.start });
    expect(label).toContain('arrow keys');
  });

  it('labels player position', () => {
    expect(playerLabel({ x: 0, y: 0 }, maze)).toBe('Player at column 1, row 1 of 6 by 6');
  });

  it('status message reflects pass count and win', () => {
    expect(statusMessage({ maze, gates, results: { a: true }, testIds, player: maze.start })).toContain('1/3');
    expect(statusMessage({ maze, gates, results: { a: true, b: true, c: true }, testIds, player: maze.start, won: true })).toContain('You win');
  });

  it('resolves reduced motion strictly', () => {
    expect(resolveReducedMotion(true)).toBe(true);
    expect(resolveReducedMotion(false)).toBe(false);
    expect(resolveReducedMotion(undefined)).toBe(false);
    expect(resolveReducedMotion(null)).toBe(false);
  });

  it('tracks keyboard-only mode', () => {
    const t = new InputTracker();
    expect(t.isKeyboardOnly()).toBe(false);
    t.record('keyboard');
    expect(t.isKeyboardOnly()).toBe(true);
    t.record('pointer');
    expect(t.isKeyboardOnly()).toBe(false);
    t.record('keyboard');
    expect(t.isKeyboardOnly()).toBe(true);
    t.reset();
    expect(t.isKeyboardOnly()).toBe(false);
  });

  it('announces moves', () => {
    expect(moveAnnouncement({ x: 2, y: 3 }, maze, false)).toBe('Moved to column 3, row 4');
    expect(moveAnnouncement({ x: 2, y: 3 }, maze, true)).toBe('Blocked');
  });
});
