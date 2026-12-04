// Gate/test-binding model. DOM-free.
import type { Maze, Point, Direction } from './maze';
import { opposite, delta, inBounds } from './maze';

export interface Gate {
  /** Unique gate id (e.g. "gate-0") */
  id: string;
  /** Test id this gate is bound to */
  testId: string;
  /** The two cells the corridor connects (order-independent) */
  a: Point;
  b: Point;
}

export type TestResults = Record<string, boolean>;

export function gateKey(a: Point, b: Point): string {
  const ka = `${a.x},${a.y}`;
  const kb = `${b.x},${b.y}`;
  return ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
}

export function isAdjacent(a: Point, b: Point): boolean {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;
}

/** Find the direction from `from` toward `to`, or null if not adjacent. */
export function dirToward(from: Point, to: Point): Direction | null {
  if (to.x === from.x + 1 && to.y === from.y) return 'E';
  if (to.x === from.x - 1 && to.y === from.y) return 'W';
  if (to.y === from.y + 1 && to.x === from.x) return 'S';
  if (to.y === from.y - 1 && to.x === from.x) return 'N';
  return null;
}

/** All open corridors (edges between adjacent cells with no wall). */
export function corridors(maze: Maze): { a: Point; b: Point }[] {
  const out: { a: Point; b: Point }[] = [];
  for (let y = 0; y < maze.height; y++) {
    for (let x = 0; x < maze.width; x++) {
      const p = { x, y };
      const w = maze.walls[y][x];
      if (!w.E && x + 1 < maze.width) out.push({ a: p, b: { x: x + 1, y } });
      if (!w.S && y + 1 < maze.height) out.push({ a: p, b: { x, y: y + 1 } });
    }
  }
  return out;
}

/**
 * Assign gates to corridors deterministically.
 * Picks `testIds.length` corridors spread across the maze (evenly spaced
 * through the corridor list, seeded shuffle) and binds one test id each.
 */
export function assignGates(maze: Maze, testIds: string[], seed = 0): Gate[] {
  const list = corridors(maze);
  if (testIds.length === 0) return [];
  if (testIds.length > list.length) throw new Error('More tests than corridors');
  // Seeded shuffle of corridor indices
  const idx = list.map((_, i) => i);
  let s = seed >>> 0;
  const rng = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return testIds.map((testId, i) => {
    const c = list[idx[i]];
    return { id: `gate-${i}`, testId, a: c.a, b: c.b };
  });
}

export function gateForEdge(gates: Gate[], from: Point, dir: Direction): Gate | null {
  const d = delta(dir);
  const to = { x: from.x + d.x, y: from.y + d.y };
  const key = gateKey(from, to);
  return gates.find((g) => gateKey(g.a, g.b) === key) ?? null;
}

export function isGateOpen(gate: Gate, results: TestResults): boolean {
  return results[gate.testId] === true;
}

/** Effective corridor openness: no wall AND gate (if any) is open. */
export function isCorridorOpen(maze: Maze, gates: Gate[], results: TestResults, from: Point, dir: Direction): boolean {
  if (!inBounds(maze, from)) return false;
  if (maze.walls[from.y][from.x][dir]) return false;
  const gate = gateForEdge(gates, from, dir);
  if (gate && !isGateOpen(gate, results)) return false;
  return true;
}

/** Neighbor cell through an open (ungated or passing) corridor. */
export function neighborWithGates(maze: Maze, gates: Gate[], results: TestResults, from: Point, dir: Direction): Point | null {
  if (!isCorridorOpen(maze, gates, results, from, dir)) return null;
  const d = delta(dir);
  return { x: from.x + d.x, y: from.y + d.y };
}

/** Cells reachable from start with gates applied. */
export function reachableWithGates(maze: Maze, gates: Gate[], results: TestResults): Point[] {
  const seen = new Set<string>();
  const stack: Point[] = [maze.start];
  const out: Point[] = [];
  const key = (p: Point) => `${p.x},${p.y}`;
  while (stack.length) {
    const cur = stack.pop()!;
    const k = key(cur);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(cur);
    for (const dir of ['N', 'E', 'S', 'W'] as Direction[]) {
      const next = neighborWithGates(maze, gates, results, cur, dir);
      if (next && !seen.has(key(next))) stack.push(next);
    }
  }
  return out;
}

/** True if the end cell is reachable with gates applied. */
export function pathToEnd(maze: Maze, gates: Gate[], results: TestResults): boolean {
  return reachableWithGates(maze, gates, results).some((p) => p.x === maze.end.x && p.y === maze.end.y);
}

export { opposite };
