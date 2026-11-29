import { describe, it, expect } from 'vitest';
import {
  buildMatrix,
  findMatrixDuplicates,
  generateRandomValidDate,
  isMatrixUnique,
  RAMANUJAN_DATE,
  RAMANUJAN_NUMBERS,
  solveMagicSquare,
  splitDateString,
} from './solver';
import { evaluateGroup, MAGIC_PATTERNS } from './patterns';

describe('Ramanujan Magic Square math engine', () => {
  it('produces Ramanujan historical square for 1887-12-22 with i = 1 and sum 139', () => {
    const split = splitDateString(RAMANUJAN_DATE);
    expect(split).toEqual(RAMANUJAN_NUMBERS);

    const res = solveMagicSquare(RAMANUJAN_NUMBERS);
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.i).toBe(1);
    expect(res.magicSum).toBe(139);
    expect(res.matrix).toEqual([
      [22, 12, 18, 87],
      [88, 17, 9, 25],
      [10, 24, 89, 16],
      [19, 86, 23, 11],
    ]);
    expect(isMatrixUnique(res.matrix)).toBe(true);
  });

  it('rejects duplicate birthdays with exact colliding values', () => {
    const dup1 = splitDateString('2014-05-20');
    expect(dup1).toEqual([20, 5, 20, 14]);
    const res1 = solveMagicSquare(dup1!);
    expect(res1.ok).toBe(false);
    if (!res1.ok) {
      expect(res1.errorType).toBe('duplicate');
      expect(res1.duplicates).toEqual([20]);
    }

    const dup2 = splitDateString('2011-11-11');
    expect(dup2).toEqual([11, 11, 20, 11]);
    const res2 = solveMagicSquare(dup2!);
    expect(res2.ok).toBe(false);
    if (!res2.ok) {
      expect(res2.errorType).toBe('duplicate');
      expect(res2.duplicates).toEqual([11]);
    }
  });

  it('rejects non-integer inputs cleanly', () => {
    const res = solveMagicSquare(['12', 'abc', '5.5', '']);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.errorType).toBe('invalid');
      expect(res.invalidIndices).toEqual([1, 2, 3]);
    }
  });

  it('accepts zero and negative custom numbers cleanly with 16 unique values and zero penalty', () => {
    const res = solveMagicSquare([-5, 0, 3, 12]);
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.magicSum).toBe(10);
    expect(isMatrixUnique(res.matrix)).toBe(true);
    expect(res.i).not.toBe(0);
    // Verify negative / zero inputs don't fail or skip i = 1 unnecessarily when valid
    const mAtPlus1 = buildMatrix(-5, 0, 3, 12, 1);
    if (isMatrixUnique(mAtPlus1)) {
      expect(res.i).toBe(1);
    }

    for (const pattern of MAGIC_PATTERNS) {
      for (const group of pattern.groups) {
        const { sum } = evaluateGroup(res.matrix, group);
        expect(sum).toBe(10);
      }
    }
  });

  it('verifies every group in all 9 patterns sums to A+B+C+D across 20 random valid dates', () => {
    expect(MAGIC_PATTERNS).toHaveLength(9);

    for (let run = 0; run < 20; run++) {
      const dateIso = generateRandomValidDate();
      const nums = splitDateString(dateIso);
      expect(nums).not.toBeNull();
      expect(new Set(nums!).size).toBe(4);

      const res = solveMagicSquare(nums!);
      expect(res.ok).toBe(true);
      if (!res.ok) continue;

      const expectedSum = nums![0] + nums![1] + nums![2] + nums![3];
      expect(res.magicSum).toBe(expectedSum);
      expect(isMatrixUnique(res.matrix)).toBe(true);

      for (const pattern of MAGIC_PATTERNS) {
        for (const group of pattern.groups) {
          expect(group.cells).toHaveLength(4);
          const { sum } = evaluateGroup(res.matrix, group);
          expect(sum).toBe(expectedSum);
        }
      }
    }
  });

  it('generateRandomValidDate always produces 4 distinct components across 100 calls', () => {
    for (let k = 0; k < 100; k++) {
      const dateStr = generateRandomValidDate();
      const parts = splitDateString(dateStr);
      expect(parts).not.toBeNull();
      expect(new Set(parts!).size).toBe(4);
      const year = Number(dateStr.slice(0, 4));
      expect(year).toBeGreaterThanOrEqual(1900);
      expect(year).toBeLessThanOrEqual(2026);
    }
  });

  it('detects collisions when i = 0 or a colliding i is supplied', () => {
    const m0 = buildMatrix(22, 12, 18, 87, 0);
    expect(isMatrixUnique(m0)).toBe(false);
    expect(findMatrixDuplicates(m0).sort((x, y) => x - y)).toEqual([12, 18, 22, 87]);
  });
});
