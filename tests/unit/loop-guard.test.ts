import { describe, expect, it } from 'vitest';
import { guardInfiniteLoops, INFINITE_LOOP_ERROR_CODE } from '@/lib/runtime/loopGuard';

describe('AST infinite loop guard', () => {
  it('stops an infinite while loop without freezing', () => {
    const result = guardInfiniteLoops('while (true) {}', 50);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.loopsGuarded).toBe(1);
    expect(() => new Function(result.code)()).toThrow(INFINITE_LOOP_ERROR_CODE);
  });

  it('stops a single-statement infinite for loop', () => {
    const result = guardInfiniteLoops('let x = 0;\nfor (;;) x++;', 50);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(() => new Function(result.code)()).toThrow(INFINITE_LOOP_ERROR_CODE);
  });

  it('allows normal finite loops to run cleanly', () => {
    const result = guardInfiniteLoops(
      'function sum() {\n  let total = 0;\n  for (let i = 1; i <= 5; i++) { total += i; }\n  return total;\n}',
      100,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const value = new Function(`${result.code}\nreturn sum();`)();
    expect(value).toBe(15);
  });

  it('reports line and column when learner JS has a syntax error', () => {
    const result = guardInfiniteLoops('const a = 1;\nconst b = ;');
    expect(result.ok).toBe(false);
    if (result.ok) return;

    expect(result.error.name).toBe('SyntaxError');
    expect(result.error.line).toBe(2);
  });
});
