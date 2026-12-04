// Movement and cell-to-cell animation. DOM-free (no window/document).
import type { Maze, Point, Direction } from '../core/maze';
import { neighborWithGates } from '../core/gates';
import type { Gate, TestResults } from '../core/gates';

export interface PlayerAnim {
  from: Point;
  to: Point;
  /** 0..1 progress */
  t: number;
  durationMs: number;
}

/** Attempt a move; returns the destination cell or null if blocked. */
export function tryMove(
  maze: Maze, gates: Gate[], results: TestResults, player: Point, dir: Direction
): Point | null {
  return neighborWithGates(maze, gates, results, player, dir);
}

/** Map a keyboard key to a direction (arrows + WASD). */
export function directionFromKey(key: string): Direction | null {
  switch (key) {
    case 'ArrowUp': case 'w': case 'W': return 'N';
    case 'ArrowDown': case 's': case 'S': return 'S';
    case 'ArrowLeft': case 'a': case 'A': return 'W';
    case 'ArrowRight': case 'd': case 'D': return 'E';
    default: return null;
  }
}

/**
 * Direction from a tap/click point relative to the player's screen position.
 * Returns null if the tap is essentially on the player.
 */
export function directionFromTap(tap: Point, playerScreen: Point, threshold = 4): Direction | null {
  const dx = tap.x - playerScreen.x;
  const dy = tap.y - playerScreen.y;
  if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return null;
  return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'E' : 'W') : (dy > 0 ? 'S' : 'N');
}

/** Start an animation from `from` to `to`. */
export function startAnim(from: Point, to: Point, durationMs = 120): PlayerAnim {
  return { from: { ...from }, to: { ...to }, t: 0, durationMs };
}

/** Advance an animation by `dtMs`; returns a new anim (t clamped to 1). */
export function stepAnim(anim: PlayerAnim, dtMs: number): PlayerAnim {
  if (anim.durationMs <= 0) return { ...anim, t: 1 };
  const t = Math.min(1, anim.t + dtMs / anim.durationMs);
  return { ...anim, t };
}

/** Interpolated position (cell units). */
export function animatedPosition(anim: PlayerAnim): Point {
  return {
    x: anim.from.x + (anim.to.x - anim.from.x) * anim.t,
    y: anim.from.y + (anim.to.y - anim.from.y) * anim.t,
  };
}

/** Eased position (smoothstep) for nicer motion. */
export function easedPosition(anim: PlayerAnim): Point {
  const t = anim.t * anim.t * (3 - 2 * anim.t);
  return {
    x: anim.from.x + (anim.to.x - anim.from.x) * t,
    y: anim.from.y + (anim.to.y - anim.from.y) * t,
  };
}

/**
 * A small movement controller: applies moves and animates.
 * Pure/deterministic — caller drives the clock.
 */
export class MovementController {
  player: Point;
  anim: PlayerAnim | null = null;
  reducedMotion: boolean;

  constructor(start: Point, reducedMotion = false) {
    this.player = { ...start };
    this.reducedMotion = reducedMotion;
  }

  /** Try to move in a direction; returns true if a move was started. */
  move(maze: Maze, gates: Gate[], results: TestResults, dir: Direction): boolean {
    if (this.anim && this.anim.t < 1) return false; // mid-animation
    const next = tryMove(maze, gates, results, this.player, dir);
    if (!next) return false;
    if (this.reducedMotion) {
      this.player = next;
      this.anim = null;
    } else {
      this.anim = startAnim(this.player, next);
      this.player = next; // logical position updates immediately
    }
    return true;
  }

  /** Advance clock; returns true if animation finished this tick. */
  tick(dtMs: number): boolean {
    if (!this.anim) return false;
    this.anim = stepAnim(this.anim, dtMs);
    if (this.anim.t >= 1) {
      this.anim = null;
      return true;
    }
    return false;
  }

  /** Current render position (cell units). */
  position(): Point {
    if (this.anim) return easedPosition(this.anim);
    return { ...this.player };
  }
}
