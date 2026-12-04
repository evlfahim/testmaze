// Canvas renderer for TestMaze. UI layer (DOM-dependent), but the draw
// function only needs a minimal CanvasRenderingContext2D-like interface,
// so it can be smoke-tested headlessly.
import type { Maze, Point } from '../core/maze';
import type { Gate, TestResults } from '../core/gates';
import { passRate } from '../core/runner';
import { formatTime } from '../core/score';

export interface RenderState {
  maze: Maze;
  gates: Gate[];
  results: TestResults;
  player: Point;
  testIds: string[];
  /** 0..1 animation progress of player between cells (optional) */
  playerAnim?: { from: Point; to: Point; t: number };
  reducedMotion?: boolean;
  theme?: Theme;
  /** Optional level/timer/score HUD extras */
  levelName?: string;
  timeMs?: number;
  score?: number;
  won?: boolean;
}

export interface Theme {
  bg: string;
  wall: string;
  corridor: string;
  start: string;
  end: string;
  player: string;
  gateOpen: string;
  gateClosed: string;
  hudText: string;
  hudBg: string;
}

export const defaultTheme: Theme = {
  bg: '#0f172a',
  wall: '#e2e8f0',
  corridor: '#1e293b',
  start: '#22c55e',
  end: '#f59e0b',
  player: '#38bdf8',
  gateOpen: '#22c55e',
  gateClosed: '#ef4444',
  hudText: '#e2e8f0',
  hudBg: '#111827',
};

/** Minimal 2D context surface used by the renderer (subset of CanvasRenderingContext2D). */
export interface Ctx2D {
  fillStyle: string | object;
  strokeStyle: string | object;
  lineWidth: number;
  font: string;
  textAlign: string;
  textBaseline: string;
  fillRect(x: number, y: number, w: number, h: number): void;
  strokeRect(x: number, y: number, w: number, h: number): void;
  clearRect(x: number, y: number, w: number, h: number): void;
  beginPath(): void;
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  stroke(): void;
  fill(): void;
  arc(x: number, y: number, r: number, start: number, end: number): void;
  fillText(text: string, x: number, y: number): void;
  save(): void;
  restore(): void;
  translate(x: number, y: number): void;
}

export interface Layout {
  cell: number;
  originX: number;
  originY: number;
  hudHeight: number;
  width: number;
  height: number;
}

export function computeLayout(maze: Maze, width: number, height: number, hudHeight = 48): Layout {
  const availH = height - hudHeight;
  const cell = Math.max(8, Math.floor(Math.min(width / maze.width, availH / maze.height)));
  const originX = Math.floor((width - cell * maze.width) / 2);
  const originY = hudHeight + Math.floor((availH - cell * maze.height) / 2);
  return { cell, originX, originY, hudHeight, width, height };
}

function playerPos(state: RenderState): Point {
  const a = state.playerAnim;
  if (a && !state.reducedMotion && a.t < 1) {
    return { x: a.from.x + (a.to.x - a.from.x) * a.t, y: a.from.y + (a.to.y - a.from.y) * a.t };
  }
  return state.player;
}

export function drawGame(ctx: Ctx2D, state: RenderState, width: number, height: number): void {
  const theme = state.theme ?? defaultTheme;
  const { maze } = state;
  const l = computeLayout(maze, width, height);

  // Background
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, width, height);

  // Corridors
  ctx.fillStyle = theme.corridor;
  ctx.fillRect(l.originX, l.originY, l.cell * maze.width, l.cell * maze.height);

  // Start / end markers
  ctx.fillStyle = theme.start;
  ctx.fillRect(l.originX + maze.start.x * l.cell + 2, l.originY + maze.start.y * l.cell + 2, l.cell - 4, l.cell - 4);
  ctx.fillStyle = theme.end;
  ctx.fillRect(l.originX + maze.end.x * l.cell + 2, l.originY + maze.end.y * l.cell + 2, l.cell - 4, l.cell - 4);

  // Walls
  ctx.strokeStyle = theme.wall;
  ctx.lineWidth = Math.max(1, l.cell * 0.08);
  ctx.beginPath();
  for (let y = 0; y < maze.height; y++) {
    for (let x = 0; x < maze.width; x++) {
      const w = maze.walls[y][x];
      const x0 = l.originX + x * l.cell;
      const y0 = l.originY + y * l.cell;
      if (w.N) { ctx.moveTo(x0, y0); ctx.lineTo(x0 + l.cell, y0); }
      if (w.S) { ctx.moveTo(x0, y0 + l.cell); ctx.lineTo(x0 + l.cell, y0 + l.cell); }
      if (w.W) { ctx.moveTo(x0, y0); ctx.lineTo(x0, y0 + l.cell); }
      if (w.E) { ctx.moveTo(x0 + l.cell, y0); ctx.lineTo(x0 + l.cell, y0 + l.cell); }
    }
  }
  ctx.stroke();

  // Gates (drawn as colored bars across the corridor)
  for (const g of state.gates) {
    const open = state.results[g.testId] === true;
    const mx = (g.a.x + g.b.x) / 2;
    const my = (g.a.y + g.b.y) / 2;
    const cx = l.originX + (mx + 0.5) * l.cell;
    const cy = l.originY + (my + 0.5) * l.cell;
    const horizontal = g.a.y === g.b.y; // corridor runs E-W -> gate bar vertical
    ctx.strokeStyle = open ? theme.gateOpen : theme.gateClosed;
    ctx.lineWidth = Math.max(2, l.cell * 0.18);
    ctx.beginPath();
    if (horizontal) {
      ctx.moveTo(cx, cy - l.cell * 0.4);
      ctx.lineTo(cx, cy + l.cell * 0.4);
    } else {
      ctx.moveTo(cx - l.cell * 0.4, cy);
      ctx.lineTo(cx + l.cell * 0.4, cy);
    }
    ctx.stroke();
  }

  // Player
  const p = playerPos(state);
  const px = l.originX + (p.x + 0.5) * l.cell;
  const py = l.originY + (p.y + 0.5) * l.cell;
  ctx.fillStyle = theme.player;
  ctx.beginPath();
  ctx.arc(px, py, l.cell * 0.32, 0, Math.PI * 2);
  ctx.fill();

  // HUD
  ctx.fillStyle = theme.hudBg;
  ctx.fillRect(0, 0, width, l.hudHeight);
  const rate = passRate(state.results, state.testIds);
  const passed = state.testIds.filter((id) => state.results[id] === true).length;
  ctx.fillStyle = theme.hudText;
  ctx.font = `${Math.max(12, Math.floor(l.hudHeight * 0.32))}px system-ui, sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const left = `Tests ${passed}/${state.testIds.length}  (${Math.round(rate * 100)}%)`;
  ctx.fillText(left, 12, l.hudHeight / 2);
  ctx.textAlign = 'center';
  const mid = [state.levelName, state.timeMs !== undefined ? formatTime(state.timeMs) : null, state.score !== undefined ? `Score ${state.score}` : null].filter(Boolean).join('   ');
  if (mid) ctx.fillText(mid, width / 2, l.hudHeight / 2);
  ctx.textAlign = 'right';
  ctx.fillText(state.won ? 'WIN' : 'TestMaze', width - 12, l.hudHeight / 2);
}
