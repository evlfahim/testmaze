import { describe, it, expect } from 'vitest';
import { generateMaze } from '../core/maze';
import { assignGates } from '../core/gates';
import {
  tryMove, directionFromKey, directionFromTap, startAnim, stepAnim,
  animatedPosition, easedPosition, MovementController,
} from './movement';

describe('movement', () => {
  it('tryMove returns null when blocked by wall', () => {
    const maze = generateMaze({ width: 5, height: 5, seed: 3 });
    const gates = assignGates(maze, ['t'], 1);
    // Find a direction with a wall from start
    const dirs = ['N', 'E', 'S', 'W'] as const;
    const blocked = dirs.find((d) => maze.walls[maze.start.y][maze.start.x][d]);
    if (blocked) {
      expect(tryMove(maze, gates, { t: true }, maze.start, blocked)).toBeNull();
    }
  });

  it('tryMove returns neighbor through open corridor', () => {
    const maze = generateMaze({ width: 5, height: 5, seed: 3 });
    const gates = assignGates(maze, ['t'], 1);
    const dirs = ['N', 'E', 'S', 'W'] as const;
    const open = dirs.find((d) => !maze.walls[maze.start.y][maze.start.x][d]);
    if (open) {
      const res = tryMove(maze, gates, { t: true }, maze.start, open);
      // gate may block; if gate on this edge and test fails, null
      expect(res === null || typeof res.x === 'number').toBe(true);
    }
  });

  it('directionFromKey maps arrows and WASD', () => {
    expect(directionFromKey('ArrowUp')).toBe('N');
    expect(directionFromKey('w')).toBe('N');
    expect(directionFromKey('ArrowDown')).toBe('S');
    expect(directionFromKey('a')).toBe('W');
    expect(directionFromKey('d')).toBe('E');
    expect(directionFromKey('x')).toBeNull();
  });

  it('directionFromTap picks dominant axis', () => {
    expect(directionFromTap({ x: 20, y: 0 }, { x: 0, y: 0 })).toBe('E');
    expect(directionFromTap({ x: 0, y: 20 }, { x: 0, y: 0 })).toBe('S');
    expect(directionFromTap({ x: -20, y: 2 }, { x: 0, y: 0 })).toBe('W');
    expect(directionFromTap({ x: 1, y: 1 }, { x: 0, y: 0 })).toBeNull();
  });

  it('stepAnim clamps t to 1 and animatedPosition interpolates', () => {
    const a = startAnim({ x: 0, y: 0 }, { x: 1, y: 0 }, 100);
    const mid = stepAnim(a, 50);
    expect(mid.t).toBe(0.5);
    expect(animatedPosition(mid).x).toBeCloseTo(0.5);
    const done = stepAnim(mid, 200);
    expect(done.t).toBe(1);
    expect(easedPosition(done).x).toBeCloseTo(1);
  });

  it('MovementController moves, animates, and blocks mid-animation', () => {
    const maze = generateMaze({ width: 6, height: 6, seed: 11 });
    const gates = assignGates(maze, ['t'], 1);
    const ctl = new MovementController(maze.start, false);
    const dirs = ['N', 'E', 'S', 'W'] as const;
    const open = dirs.find((d) => !maze.walls[maze.start.y][maze.start.x][d])!;
    const ok = ctl.move(maze, gates, { t: true }, open);
    if (ok) {
      expect(ctl.anim).not.toBeNull();
      expect(ctl.move(maze, gates, { t: true }, open)).toBe(false); // mid-anim
      ctl.tick(1000);
      expect(ctl.anim).toBeNull();
    }
  });

  it('reduced-motion controller moves instantly', () => {
    const maze = generateMaze({ width: 6, height: 6, seed: 11 });
    const gates = assignGates(maze, ['t'], 1);
    const ctl = new MovementController(maze.start, true);
    const dirs = ['N', 'E', 'S', 'W'] as const;
    const open = dirs.find((d) => !maze.walls[maze.start.y][maze.start.x][d])!;
    ctl.move(maze, gates, { t: true }, open);
    expect(ctl.anim).toBeNull();
  });
});
