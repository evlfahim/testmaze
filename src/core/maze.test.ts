import { describe, it, expect } from 'vitest';
import { generateMaze, reachableCells, neighbor, inBounds, createRng } from './maze';

describe('generateMaze', () => {
  it('is deterministic for a given seed', () => {
    const a = generateMaze({ width: 8, height: 8, seed: 42 });
    const b = generateMaze({ width: 8, height: 8, seed: 42 });
    expect(a).toEqual(b);
  });

  it('differs across seeds', () => {
    const a = generateMaze({ width: 8, height: 8, seed: 1 });
    const b = generateMaze({ width: 8, height: 8, seed: 2 });
    expect(a.walls).not.toEqual(b.walls);
  });

  it('produces a fully connected maze (all cells reachable)', () => {
    const maze = generateMaze({ width: 10, height: 10, seed: 7 });
    const cells = reachableCells(maze);
    expect(cells.length).toBe(100);
  });

  it('has start at (0,0) and end at (w-1,h-1)', () => {
    const maze = generateMaze({ width: 6, height: 5, seed: 3 });
    expect(maze.start).toEqual({ x: 0, y: 0 });
    expect(maze.end).toEqual({ x: 5, y: 4 });
  });

  it('rejects too-small mazes', () => {
    expect(() => generateMaze({ width: 1, height: 5, seed: 1 })).toThrow();
  });
});

describe('helpers', () => {
  it('createRng is deterministic', () => {
    const r1 = createRng(123);
    const r2 = createRng(123);
    for (let i = 0; i < 10; i++) expect(r1()).toBe(r2());
  });

  it('neighbor respects walls and bounds', () => {
    const maze = generateMaze({ width: 4, height: 4, seed: 9 });
    const n = neighbor(maze, { x: 0, y: 0 }, 'N');
    expect(n).toBeNull();
    expect(inBounds(maze, { x: 0, y: 0 })).toBe(true);
    expect(inBounds(maze, { x: -1, y: 0 })).toBe(false);
  });
});
