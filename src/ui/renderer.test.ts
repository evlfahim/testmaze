import { describe, it, expect } from 'vitest';
import { generateMaze } from '../core/maze';
import { assignGates } from '../core/gates';
import { drawGame, computeLayout } from './renderer';
import type { Ctx2D } from './renderer';

function stubCtx(): Ctx2D & { calls: string[] } {
  const calls: string[] = [];
  const rec = (n: string) => () => { calls.push(n); };
  return {
    calls,
    fillStyle: '', strokeStyle: '', lineWidth: 0, font: '', textAlign: '', textBaseline: '',
    fillRect: rec('fillRect'), strokeRect: rec('strokeRect'), clearRect: rec('clearRect'),
    beginPath: rec('beginPath'), moveTo: rec('moveTo'), lineTo: rec('lineTo'),
    stroke: rec('stroke'), fill: rec('fill'), arc: rec('arc'), fillText: rec('fillText'),
    save: rec('save'), restore: rec('restore'), translate: rec('translate'),
  };
}

describe('renderer', () => {
  it('computes a layout that fits the maze', () => {
    const maze = generateMaze({ width: 10, height: 10, seed: 1 });
    const l = computeLayout(maze, 800, 600);
    expect(l.cell).toBeGreaterThan(0);
    expect(l.originX + l.cell * 10).toBeLessThanOrEqual(800);
    expect(l.originY + l.cell * 10).toBeLessThanOrEqual(600);
  });

  it('draws without throwing and emits HUD text', () => {
    const maze = generateMaze({ width: 8, height: 8, seed: 7 });
    const testIds = ['t1', 't2'];
    const gates = assignGates(maze, testIds, 1);
    const ctx = stubCtx();
    drawGame(ctx, {
      maze, gates, results: { t1: true, t2: false },
      player: maze.start, testIds,
    }, 640, 480);
    expect(ctx.calls).toContain('fillRect');
    expect(ctx.calls).toContain('arc');
    expect(ctx.calls).toContain('fillText');
  });

  it('handles reduced motion and animation progress', () => {
    const maze = generateMaze({ width: 6, height: 6, seed: 3 });
    const ctx = stubCtx();
    drawGame(ctx, {
      maze, gates: [], results: {}, player: maze.start, testIds: [],
      playerAnim: { from: maze.start, to: { x: 1, y: 0 }, t: 0.5 },
      reducedMotion: true,
    }, 400, 400);
    expect(ctx.calls).toContain('arc');
  });
});
