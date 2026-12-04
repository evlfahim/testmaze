import { describe, it, expect } from 'vitest';
import {
  emptyProgress, loadProgress, saveProgress, selectLevel, recordResult, unlockedLevels,
  PROGRESS_KEY, type StorageLike,
} from './levels';
import { LEVELS } from './score';

function memStorage(initial: Record<string, string> = {}): StorageLike & { data: Record<string, string> } {
  const data: Record<string, string> = { ...initial };
  return {
    data,
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = v; },
  };
}

describe('loadProgress', () => {
  it('returns empty progress with no storage', () => {
    expect(loadProgress(null)).toEqual(emptyProgress());
  });
  it('returns empty progress on corrupt JSON', () => {
    const s = memStorage({ [PROGRESS_KEY]: '{not json' });
    expect(loadProgress(s)).toEqual(emptyProgress());
  });
  it('round-trips saved progress', () => {
    const s = memStorage();
    const p = { unlocked: 3, bestScores: { 'level-1': 1200 }, completed: ['level-1'] };
    saveProgress(s, p);
    expect(loadProgress(s)).toEqual(p);
  });
  it('clamps unlocked to valid range and drops bad bestScores', () => {
    const s = memStorage({ [PROGRESS_KEY]: JSON.stringify({ unlocked: 99, bestScores: { a: 5, b: -1, c: 'x' }, completed: ['a', 1] }) });
    const p = loadProgress(s);
    expect(p.unlocked).toBe(LEVELS.length);
    expect(p.bestScores).toEqual({ a: 5 });
    expect(p.completed).toEqual(['a']);
  });
});

describe('selectLevel', () => {
  it('returns level for unlocked index', () => {
    expect(selectLevel(0, { unlocked: 2, bestScores: {}, completed: [] }).id).toBe('level-1');
  });
  it('throws for locked or out-of-range index', () => {
    const p = { unlocked: 1, bestScores: {}, completed: [] };
    expect(() => selectLevel(1, p)).toThrow(/locked/);
    expect(() => selectLevel(-1, p)).toThrow();
    expect(() => selectLevel(99, p)).toThrow();
  });
});

describe('recordResult', () => {
  it('records best score and unlocks next level on win', () => {
    const p = recordResult(emptyProgress(), 0, 800, true);
    expect(p.bestScores['level-1']).toBe(800);
    expect(p.completed).toContain('level-1');
    expect(p.unlocked).toBe(2);
  });
  it('keeps higher best score only', () => {
    let p = recordResult(emptyProgress(), 0, 900, false);
    p = recordResult(p, 0, 500, false);
    expect(p.bestScores['level-1']).toBe(900);
  });
  it('does not unlock on loss', () => {
    const p = recordResult(emptyProgress(), 0, 300, false);
    expect(p.unlocked).toBe(1);
    expect(p.completed).toEqual([]);
  });
  it('does not mutate input', () => {
    const orig = { unlocked: 1, bestScores: {}, completed: [] };
    recordResult(orig, 0, 100, true);
    expect(orig.unlocked).toBe(1);
    expect(orig.completed).toEqual([]);
  });
});

describe('unlockedLevels', () => {
  it('returns indices 0..unlocked-1', () => {
    expect(unlockedLevels({ unlocked: 3, bestScores: {}, completed: [] })).toEqual([0, 1, 2]);
  });
});
