// Levels, scoring, and timer. DOM-free.

export interface Level {
  id: string;
  name: string;
  width: number;
  height: number;
  seed: number;
  gateCount: number;
  /** Par time in ms for scoring. */
  parTimeMs: number;
}

export const LEVELS: Level[] = [
  { id: 'level-1', name: 'Warm-up', width: 8, height: 8, seed: 101, gateCount: 2, parTimeMs: 30_000 },
  { id: 'level-2', name: 'Corridors', width: 10, height: 10, seed: 202, gateCount: 3, parTimeMs: 45_000 },
  { id: 'level-3', name: 'Gatehouse', width: 12, height: 12, seed: 303, gateCount: 4, parTimeMs: 60_000 },
  { id: 'level-4', name: 'Deep Maze', width: 14, height: 14, seed: 404, gateCount: 5, parTimeMs: 90_000 },
  { id: 'level-5', name: 'The Gauntlet', width: 16, height: 16, seed: 505, gateCount: 6, parTimeMs: 120_000 },
];

export function getLevel(index: number): Level {
  if (!Number.isInteger(index) || index < 0 || index >= LEVELS.length) {
    throw new Error(`Unknown level index ${index}`);
  }
  return LEVELS[index];
}

export function levelCount(): number {
  return LEVELS.length;
}

export interface ScoreInput {
  moves: number;
  timeMs: number;
  passRate: number; // 0..1
  won: boolean;
  parTimeMs: number;
}

/** Deterministic score: pass-rate base, move penalty, time bonus/penalty, win bonus. */
export function computeScore({ moves, timeMs, passRate, won, parTimeMs }: ScoreInput): number {
  const base = Math.round(1000 * Math.max(0, Math.min(1, passRate)));
  const movePenalty = Math.min(400, moves * 2);
  const timeRatio = parTimeMs > 0 ? timeMs / parTimeMs : 1;
  const timeBonus = timeRatio <= 1 ? Math.round(300 * (1 - timeRatio)) : Math.round(-300 * Math.min(1, timeRatio - 1));
  const winBonus = won ? 500 : 0;
  return Math.max(0, base - movePenalty + timeBonus + winBonus);
}

export interface Timer {
  start(now?: number): void;
  elapsed(now?: number): number;
  stop(now?: number): number;
  reset(): void;
  running: boolean;
}

/**
 * Timer that measures from start(). Pass a clock (e.g. () => performance.now())
 * to control the time source; otherwise Date.now() is used. Explicit `now`
 * arguments still override the clock for deterministic tests.
 */
export function createTimer(clock: () => number = () => Date.now()): Timer {
  let startAt: number | null = null;
  let stoppedAt: number | null = null;
  const now = (explicit?: number) => explicit ?? clock();
  return {
    running: false,
    start(explicit?: number) {
      startAt = now(explicit);
      stoppedAt = null;
      this.running = true;
    },
    elapsed(explicit?: number) {
      if (startAt === null) return 0;
      const end = stoppedAt ?? now(explicit);
      return Math.max(0, end - startAt);
    },
    stop(explicit?: number) {
      if (startAt === null) return 0;
      stoppedAt = now(explicit);
      this.running = false;
      return this.elapsed();
    },
    reset() {
      startAt = null;
      stoppedAt = null;
      this.running = false;
    },
  };
}

/** Format ms as m:ss. */
export function formatTime(ms: number): string {
  const total = Math.floor(Math.max(0, ms) / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}
