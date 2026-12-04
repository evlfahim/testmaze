// In-browser test runner adapter and gate state machine. DOM-free.
import type { TestResults } from './gates';

/** Adapter interface for running a single test. */
export interface TestAdapter {
  name: string;
  run(): Promise<boolean> | boolean;
}

export type GateStatus = 'pending' | 'pass' | 'fail';

export interface GateState {
  testId: string;
  status: GateStatus;
}

export interface RunnerOptions {
  /** Optional async delay per test (ms) to simulate async runners. */
  delayMs?: number;
  /** Optional clock for delays (defaults to setTimeout). */
  sleep?: (ms: number) => Promise<void>;
}

const defaultSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/**
 * Runs a set of tests and produces a TestResults map plus per-test status.
 * Failures (thrown errors or false) are treated as fail, never thrown.
 */
export async function runTests(
  tests: TestAdapter[],
  options: RunnerOptions = {}
): Promise<{ results: TestResults; states: GateState[] }> {
  const sleep = options.sleep ?? defaultSleep;
  const delay = options.delayMs ?? 0;
  const results: TestResults = {};
  const states: GateState[] = [];
  for (const t of tests) {
    let status: GateStatus = 'pending';
    states.push({ testId: t.name, status });
    if (delay > 0) await sleep(delay);
    try {
      const ok = await t.run();
      status = ok ? 'pass' : 'fail';
    } catch {
      status = 'fail';
    }
    results[t.name] = status === 'pass';
    states[states.length - 1] = { testId: t.name, status };
  }
  return { results, states };
}

/** Gate state machine: maps test results to gate open/closed. */
export function gateStatus(results: TestResults, testId: string): GateStatus {
  if (!(testId in results)) return 'pending';
  return results[testId] ? 'pass' : 'fail';
}

export function allPassed(results: TestResults, testIds: string[]): boolean {
  return testIds.every((id) => results[id] === true);
}

export function passRate(results: TestResults, testIds: string[]): number {
  if (testIds.length === 0) return 1;
  const passed = testIds.filter((id) => results[id] === true).length;
  return passed / testIds.length;
}
