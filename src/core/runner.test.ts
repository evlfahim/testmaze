import { describe, it, expect } from 'vitest';
import { runTests, gateStatus, allPassed, passRate } from './runner';

describe('runTests', () => {
  it('runs sync tests and records pass/fail', async () => {
    const { results, states } = await runTests([
      { name: 'a', run: () => true },
      { name: 'b', run: () => false },
    ]);
    expect(results).toEqual({ a: true, b: false });
    expect(states.map((s) => s.status)).toEqual(['pass', 'fail']);
  });

  it('supports async tests', async () => {
    const { results } = await runTests([
      { name: 'async-pass', run: async () => true },
      { name: 'async-fail', run: async () => false },
    ]);
    expect(results).toEqual({ 'async-pass': true, 'async-fail': false });
  });

  it('treats thrown errors as fail', async () => {
    const { results, states } = await runTests([
      { name: 'boom', run: () => { throw new Error('x'); } },
    ]);
    expect(results.boom).toBe(false);
    expect(states[0].status).toBe('fail');
  });

  it('applies delay via injected sleep', async () => {
    const calls: number[] = [];
    const sleep = async (ms: number) => { calls.push(ms); };
    await runTests([{ name: 't', run: () => true }], { delayMs: 5, sleep });
    expect(calls).toEqual([5]);
  });
});

describe('gate state machine', () => {
  it('gateStatus maps results', () => {
    expect(gateStatus({ a: true }, 'a')).toBe('pass');
    expect(gateStatus({ a: false }, 'a')).toBe('fail');
    expect(gateStatus({}, 'a')).toBe('pending');
  });

  it('allPassed requires every test', () => {
    expect(allPassed({ a: true, b: true }, ['a', 'b'])).toBe(true);
    expect(allPassed({ a: true, b: false }, ['a', 'b'])).toBe(false);
    expect(allPassed({}, [])).toBe(true);
  });

  it('passRate computes fraction', () => {
    expect(passRate({ a: true, b: false, c: true }, ['a', 'b', 'c'])).toBeCloseTo(2 / 3);
    expect(passRate({}, [])).toBe(1);
  });
});
