import { describe, it, expect } from 'vitest';
import { generateMaze } from './maze';
import {
  assignGates, corridors, gateForEdge, isCorridorOpen, reachableWithGates, pathToEnd, gateKey,
} from './gates';

describe('gates', () => {
  it('assigns one gate per test id to distinct corridors', () => {
    const maze = generateMaze({ width: 6, height: 6, seed: 42 });
    const gates = assignGates(maze, ['t1', 't2', 't3'], 1);
    expect(gates).toHaveLength(3);
    const keys = new Set(gates.map((g) => gateKey(g.a, g.b)));
    expect(keys.size).toBe(3);
    for (const g of gates) {
      expect(Math.abs(g.a.x - g.b.x) + Math.abs(g.a.y - g.b.y)).toBe(1);
    }
  });

  it('is deterministic for the same seed', () => {
    const maze = generateMaze({ width: 5, height: 5, seed: 7 });
    const a = assignGates(maze, ['t1', 't2'], 9);
    const b = assignGates(maze, ['t1', 't2'], 9);
    expect(a).toEqual(b);
  });

  it('throws when more tests than corridors', () => {
    const maze = generateMaze({ width: 2, height: 2, seed: 1 });
    expect(() => assignGates(maze, ['a', 'b', 'c', 'd', 'e'], 0)).toThrow();
  });

  it('blocks corridors whose test fails, opens when passing', () => {
    const maze = generateMaze({ width: 5, height: 5, seed: 3 });
    const gates = assignGates(maze, ['t1'], 2);
    const g = gates[0];
    const dir = g.b.x > g.a.x ? 'E' : g.b.x < g.a.x ? 'W' : g.b.y > g.a.y ? 'S' : 'N';
    const from = g.a;
    expect(isCorridorOpen(maze, gates, { t1: false }, from, dir as any)).toBe(false);
    expect(isCorridorOpen(maze, gates, { t1: true }, from, dir as any)).toBe(true);
  });

  it('gateForEdge finds the gate on a corridor', () => {
    const maze = generateMaze({ width: 5, height: 5, seed: 3 });
    const gates = assignGates(maze, ['t1'], 2);
    const g = gates[0];
    const dir = g.b.x > g.a.x ? 'E' : g.b.x < g.a.x ? 'W' : g.b.y > g.a.y ? 'S' : 'N';
    expect(gateForEdge(gates, g.a, dir as any)?.id).toBe(g.id);
  });

  it('reachable set shrinks when gates fail', () => {
    const maze = generateMaze({ width: 6, height: 6, seed: 11 });
    const gates = assignGates(maze, ['t1', 't2'], 4);
    const allOpen = reachableWithGates(maze, gates, { t1: true, t2: true });
    const allClosed = reachableWithGates(maze, gates, { t1: false, t2: false });
    expect(allClosed.length).toBeLessThanOrEqual(allOpen.length);
  });

  it('pathToEnd is true when all gates pass', () => {
    const maze = generateMaze({ width: 6, height: 6, seed: 5 });
    const gates = assignGates(maze, ['t1', 't2', 't3'], 3);
    expect(pathToEnd(maze, gates, { t1: true, t2: true, t3: true })).toBe(true);
  });

  it('corridors count equals cells - 1 for a perfect maze', () => {
    const maze = generateMaze({ width: 5, height: 5, seed: 8 });
    expect(corridors(maze).length).toBe(25 - 1);
  });
});
