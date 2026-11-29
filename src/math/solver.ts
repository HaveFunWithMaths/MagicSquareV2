export type FourNumbers = [number, number, number, number];

export interface MagicSquareSuccess {
  ok: true;
  inputs: FourNumbers;
  i: number;
  magicSum: number;
  matrix: number[][];
}

export interface MagicSquareError {
  ok: false;
  errorType: 'invalid' | 'duplicate' | 'unsolvable';
  message: string;
  duplicates: number[];
  invalidIndices: number[];
  parsedValues: (number | null)[];
}

export type MagicSquareResult = MagicSquareSuccess | MagicSquareError;

export const RAMANUJAN_DATE = '1887-12-22';
export const RAMANUJAN_NUMBERS: FourNumbers = [22, 12, 18, 87];
export const MAX_SOLVER_OFFSET = 150;

/**
 * Algebraic template for each cell of Ramanujan's parameterized 4x4 magic square.
 */
export const FORMULA_MATRIX: readonly (readonly string[])[] = [
  ['A', 'B', 'C', 'D'],
  ['D + i', 'C − i', 'B − 3i', 'A + 3i'],
  ['B − 2i', 'A + 2i', 'D + 2i', 'C − 2i'],
  ['C + i', 'D − i', 'A + i', 'B − i'],
];

/**
 * Strictly parses a raw numeric or string input as a finite integer.
 */
export function parseStrictInteger(value: string | number): number | null {
  if (typeof value === 'number') {
    return Number.isInteger(value) && Number.isSafeInteger(value) ? value : null;
  }
  const trimmed = value.trim();
  if (!/^-?\d+$/.test(trimmed)) {
    return null;
  }
  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

/**
 * Builds the 4x4 Ramanujan matrix for given A, B, C, D and offset parameter i.
 */
export function buildMatrix(a: number, b: number, c: number, d: number, i: number): number[][] {
  return [
    [a, b, c, d],
    [d + i, c - i, b - 3 * i, a + 3 * i],
    [b - 2 * i, a + 2 * i, d + 2 * i, c - 2 * i],
    [c + i, d - i, a + i, b - i],
  ];
}

/**
 * Returns any values that appear more than once in the given matrix.
 */
export function findMatrixDuplicates(matrix: number[][]): number[] {
  const counts = new Map<number, number>();
  for (const row of matrix) {
    for (const val of row) {
      counts.set(val, (counts.get(val) ?? 0) + 1);
    }
  }
  const duplicates: number[] = [];
  for (const [val, count] of counts.entries()) {
    if (count > 1) {
      duplicates.push(val);
    }
  }
  return duplicates;
}

/**
 * Checks whether all 16 entries of a 4x4 matrix are strictly unique.
 */
export function isMatrixUnique(matrix: number[][]): boolean {
  return new Set(matrix.flat()).size === 16;
}

/**
 * Returns duplicated values from an array of numbers in order of first duplicate appearance.
 */
export function findDuplicateNumbers(values: number[]): number[] {
  const seen = new Set<number>();
  const duplicates = new Set<number>();
  for (const value of values) {
    if (seen.has(value)) {
      duplicates.add(value);
    } else {
      seen.add(value);
    }
  }
  return Array.from(duplicates);
}

/**
 * Solves for the smallest-magnitude non-zero integer i (+1, -1, +2, -2, ..., ±150)
 * that guarantees 16 strictly unique numbers in the 4x4 grid.
 * Zero and negative inputs are treated identically to positive inputs with zero penalty.
 */
export function solveMagicSquare(
  rawInputs: readonly [string | number, string | number, string | number, string | number],
): MagicSquareResult {
  const parsedValues = rawInputs.map(parseStrictInteger);
  const invalidIndices: number[] = [];

  parsedValues.forEach((val, idx) => {
    if (val === null) {
      invalidIndices.push(idx);
    }
  });

  if (invalidIndices.length > 0) {
    return {
      ok: false,
      errorType: 'invalid',
      message: 'Enter 4 valid whole numbers (negatives and 0 are allowed).',
      duplicates: [],
      invalidIndices,
      parsedValues,
    };
  }

  const inputs = parsedValues as FourNumbers;
  const duplicates = findDuplicateNumbers(inputs);
  if (duplicates.length > 0) {
    return {
      ok: false,
      errorType: 'duplicate',
      message: `Duplicate key detected (${duplicates.join(', ')}) — A true Magic Square needs 16 one-of-a-kind numbers.`,
      duplicates,
      invalidIndices: [],
      parsedValues,
    };
  }

  const [a, b, c, d] = inputs;
  const magicSum = a + b + c + d;

  for (let mag = 1; mag <= MAX_SOLVER_OFFSET; mag++) {
    for (const candidateI of [mag, -mag]) {
      const matrix = buildMatrix(a, b, c, d, candidateI);
      if (isMatrixUnique(matrix)) {
        return {
          ok: true,
          inputs,
          i: candidateI,
          magicSum,
          matrix,
        };
      }
    }
  }

  return {
    ok: false,
    errorType: 'unsolvable',
    message: 'Could not find a unique 16-number matrix within ±150 steps.',
    duplicates: [],
    invalidIndices: [],
    parsedValues,
  };
}

/**
 * Validates and splits a YYYY-MM-DD date string into [DD, MM, CC, YY].
 */
export function splitDateString(dateStr: string): FourNumbers | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1) {
    return null;
  }

  const daysInMonth = getDaysInMonth(year, month);
  if (day > daysInMonth) {
    return null;
  }

  const cc = Math.floor(year / 100);
  const yy = year % 100;
  return [day, month, cc, yy];
}

/**
 * Returns the exact number of days in a Gregorian calendar month.
 */
export function getDaysInMonth(year: number, month: number): number {
  const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  switch (month) {
    case 2:
      return isLeap ? 29 : 28;
    case 4:
    case 6:
    case 9:
    case 11:
      return 30;
    default:
      return 31;
  }
}

/**
 * Formats year, month, day into YYYY-MM-DD.
 */
export function formatDateISO(year: number, month: number, day: number): string {
  const y = String(year).padStart(4, '0');
  const m = String(month).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Generates a random valid calendar date between 1900 and 2026
 * guaranteed to have 4 distinct [DD, MM, CC, YY] values.
 */
export function generateRandomValidDate(excludeDate?: string): string {
  for (let attempt = 0; attempt < 250; attempt++) {
    const year = 1900 + Math.floor(Math.random() * (2026 - 1900 + 1));
    const month = 1 + Math.floor(Math.random() * 12);
    const maxDay = getDaysInMonth(year, month);
    const day = 1 + Math.floor(Math.random() * maxDay);

    const cc = Math.floor(year / 100);
    const yy = year % 100;
    if (new Set([day, month, cc, yy]).size === 4) {
      const iso = formatDateISO(year, month, day);
      if (!excludeDate || iso !== excludeDate) {
        return iso;
      }
    }
  }

  // Deterministic fallback guaranteed valid if random retries ever collided with excludeDate
  return excludeDate === '1997-04-28' ? '1984-07-23' : '1997-04-28';
}

/**
 * Formats an integer cleanly inside addition proofs (e.g. negative values in parentheses).
 */
export function formatProofTerm(n: number, isFirst: boolean): string {
  if (isFirst) {
    return String(n);
  }
  return n < 0 ? `(${n})` : String(n);
}
