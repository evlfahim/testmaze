// Seeded level selection and progress persistence. DOM-free (storage injected).
import { LEVELS, getLevel } from './score';
import type { Level } from './score';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface LevelProgress {
  /** Number of levels unlocked (1-based count). */
  unlocked: number;
  /** Best score per level id. */
  bestScores: Record<string, number>;
  /** Level ids completed (won). */
  completed: string[];
}

export const PROGRESS_KEY = 'testmaze.progress.v1';

export function emptyProgress(): LevelProgress {
  return { unlocked: 1, bestScores: {}, completed: [] };
}

export function loadProgress(storage: StorageLike | null | undefined): LevelProgress {
  if (!storage) return emptyProgress();
  try {
    const raw = storage.getItem(PROGRESS_KEY);
    if (!raw) return emptyProgress();
    const parsed = JSON.parse(raw) as Partial<LevelProgress>;
    const unlocked = typeof parsed.unlocked === 'number' && parsed.unlocked >= 1
      ? Math.min(Math.max(1, Math.floor(parsed.unlocked)), LEVELS.length)
      : 1;
    const bestScores: Record<string, number> = {};
    if (parsed.bestScores && typeof parsed.bestScores === 'object') {
      for (const [k, v] of Object.entries(parsed.bestScores)) {
        if (typeof v === 'number' && Number.isFinite(v) && v >= 0) bestScores[k] = v;
      }
    }
    const completed = Array.isArray(parsed.completed)
      ? parsed.completed.filter((x): x is string => typeof x === 'string')
      : [];
    return { unlocked, bestScores, completed };
  } catch {
    return emptyProgress();
  }
}

export function saveProgress(storage: StorageLike | null | undefined, progress: LevelProgress): void {
  if (!storage) return;
  try {
    storage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // storage unavailable (private mode, quota) — ignore
  }
}

/** Select a level by index; throws if locked or out of range. */
export function selectLevel(index: number, progress: LevelProgress): Level {
  if (!Number.isInteger(index) || index < 0 || index >= LEVELS.length) {
    throw new Error(`Unknown level index ${index}`);
  }
  if (index >= progress.unlocked) {
    throw new Error(`Level ${index + 1} is locked`);
  }
  return getLevel(index);
}

/** Record a result; returns a new progress object (does not mutate input). */
export function recordResult(progress: LevelProgress, levelIndex: number, score: number, won: boolean): LevelProgress {
  const level = getLevel(levelIndex);
  const next: LevelProgress = {
    unlocked: progress.unlocked,
    bestScores: { ...progress.bestScores },
    completed: [...progress.completed],
  };
  const prevBest = next.bestScores[level.id];
  if (score > 0 && (prevBest === undefined || score > prevBest)) {
    next.bestScores[level.id] = score;
  }
  if (won) {
    if (!next.completed.includes(level.id)) next.completed.push(level.id);
    next.unlocked = Math.min(LEVELS.length, Math.max(next.unlocked, levelIndex + 2));
  }
  return next;
}

/** Indices of unlocked levels. */
export function unlockedLevels(progress: LevelProgress): number[] {
  const out: number[] = [];
  for (let i = 0; i < progress.unlocked; i++) out.push(i);
  return out;
}
