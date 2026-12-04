import { describe, it, expect } from 'vitest';
import { LEVELS, getLevel, levelCount, computeScore, createTimer, formatTime } from './score';

describe('levels', () => {
  it('has 5 levels with increasing gate counts', () => {
    expect(levelCount()).toBe(5);
    for (let i = 1; i < LEVELS.length; i++) {
      expect(LEVELS[i].gateCount).toBeGreaterThan(LEVELS[i - 1].gateCount);
      expect(LEVELS[i].width).toBeGreaterThan(LEVELS[i - 1].width);
    }
  });

  it('getLevel returns the right level and throws on bad index', () => {
    expect(getLevel(0).id).toBe('level-1');
    expect(getLevel(4).id).toBe('level-5');
    expect(() => getLevel(-1)).toThrow();
    expect(() => getLevel(5)).toThrow();
    expect(() => getLevel(1.5)).toThrow();
  });
});

describe('computeScore', () => {
  it('gives full base for 100% pass rate and win bonus', () => {
    const s = computeScore({ moves: 0, timeMs: 0, passRate: 1, won: true, parTimeMs: 60_000 });
    expect(s).toBeGreaterThan(1000);
  });

  it('penalizes moves', () => {
    const a = computeScore({ moves: 0, timeMs: 30_000, passRate: 1, won: false, parTimeMs: 60_000 });
    const b = computeScore({ moves: 100, timeMs: 30_000, passRate: 1, won: false, parTimeMs: 60_000 });
    expect(b).toBeLessThan(a);
  });

  it('rewards beating par time and punishes exceeding it', () => {
    const fast = computeScore({ moves: 10, timeMs: 10_000, passRate: 1, won: true, parTimeMs: 60_000 });
    const slow = computeScore({ moves: 10, timeMs: 120_000, passRate: 1, won: true, parTimeMs: 60_000 });
    expect(fast).toBeGreaterThan(slow);
  });

  it('never returns negative', () => {
    const s = computeScore({ moves: 10000, timeMs: 10_000_000, passRate: 0, won: false, parTimeMs: 1000 });
    expect(s).toBeGreaterThanOrEqual(0);
  });

  it('clamps passRate', () => {
    const s = computeScore({ moves: 0, timeMs: 0, passRate: 2, won: false, parTimeMs: 60_000 });
    expect(s).toBeLessThanOrEqual(1000 + 300);
  });
});

describe('timer', () => {
  it('measures elapsed time', () => {
    const t = createTimer();
    t.start(1000);
    expect(t.elapsed(2500)).toBe(1500);
    expect(t.running).toBe(true);
  });

  it('stops and freezes elapsed time', () => {
    const t = createTimer();
    t.start(0);
    const stopped = t.stop(5000);
    expect(stopped).toBe(5000);
    expect(t.elapsed(99999)).toBe(5000);
    expect(t.running).toBe(false);
  });

  it('reset clears state', () => {
    const t = createTimer();
    t.start(0);
    t.reset();
    expect(t.elapsed(1000)).toBe(0);
    expect(t.running).toBe(false);
  });
});

describe('formatTime', () => {
  it('formats m:ss', () => {
    expect(formatTime(0)).toBe('0:00');
    expect(formatTime(65_000)).toBe('1:05');
    expect(formatTime(600_000)).toBe('10:00');
  });
});
