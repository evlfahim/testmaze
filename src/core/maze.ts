// Core maze model and seeded generator. DOM-free.

export interface Point {
  x: number;
  y: number;
}

export type Direction = 'N' | 'E' | 'S' | 'W';

export interface Maze {
  width: number;
  height: number;
  /** walls[y][x] = { N, E, S, W } booleans; true = wall present */
  walls: { N: boolean; E: boolean; S: boolean; W: boolean }[][];
  start: Point;
  end: Point;
  seed: number;
}

/** Deterministic PRNG (mulberry32). */
export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function inBounds(maze: Maze, p: Point): boolean {
  return p.x >= 0 && p.y >= 0 && p.x < maze.width && p.y < maze.height;
}

export function opposite(d: Direction): Direction {
  return d === 'N' ? 'S' : d === 'S' ? 'N' : d === 'E' ? 'W' : 'E';
}

export function delta(d: Direction): Point {
  return d === 'N' ? { x: 0, y: -1 } : d === 'S' ? { x: 0, y: 1 } : d === 'E' ? { x: 1, y: 0 } : { x: -1, y: 0 };
}

export function cellAt(maze: Maze, p: Point) {
  return maze.walls[p.y][p.x];
}

export function isOpen(maze: Maze, from: Point, dir: Direction): boolean {
  if (!inBounds(maze, from)) return false;
  return !cellAt(maze, from)[dir];
}

export function neighbor(maze: Maze, from: Point, dir: Direction): Point | null {
  const d = delta(dir);
  const to = { x: from.x + d.x, y: from.y + d.y };
  if (!inBounds(maze, to)) return null;
  if (!isOpen(maze, from, dir)) return null;
  return to;
}

/** All reachable cells from start (ignoring gates). */
export function reachableCells(maze: Maze): Point[] {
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
      const next = neighbor(maze, cur, dir);
      if (next && !seen.has(key(next))) stack.push(next);
    }
  }
  return out;
}

export interface GenerateOptions {
  width: number;
  height: number;
  seed: number;
}

/** Generate a perfect maze (recursive backtracker) with a seeded RNG. */
export function generateMaze({ width, height, seed }: GenerateOptions): Maze {
  if (width < 2 || height < 2) throw new Error('Maze must be at least 2x2');
  const rng = createRng(seed);
  const walls = Array.from({ length: height }, () =>
    Array.from({ length: width }, () => ({ N: true, E: true, S: true, W: true }))
  );
  const visited = Array.from({ length: height }, () => new Array<boolean>(width).fill(false));
  const stack: Point[] = [{ x: 0, y: 0 }];
  visited[0][0] = true;

  while (stack.length) {
    const cur = stack[stack.length - 1];
    const dirs = (['N', 'E', 'S', 'W'] as Direction[]).filter((d) => {
      const dd = delta(d);
      const nx = cur.x + dd.x;
      const ny = cur.y + dd.y;
      return nx >= 0 && ny >= 0 && nx < width && ny < height && !visited[ny][nx];
    });
    if (!dirs.length) {
      stack.pop();
      continue;
    }
    const dir = dirs[Math.floor(rng() * dirs.length)];
    const dd = delta(dir);
    const nx = cur.x + dd.x;
    const ny = cur.y + dd.y;
    walls[cur.y][cur.x][dir] = false;
    walls[ny][nx][opposite(dir)] = false;
    visited[ny][nx] = true;
    stack.push({ x: nx, y: ny });
  }

  return {
    width,
    height,
    walls,
    start: { x: 0, y: 0 },
    end: { x: width - 1, y: height - 1 },
    seed,
  };
}
