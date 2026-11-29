export type ColorToken = 'c1' | 'c2' | 'c3' | 'c4';

export type CellCoord = readonly [row: number, col: number];

export interface PatternGroup {
  id: string;
  label: string;
  color: ColorToken;
  cells: readonly CellCoord[];
}

export type PatternId =
  | 'rows'
  | 'cols'
  | 'diagonals'
  | 'edges'
  | 'quadrants'
  | 'midSquares'
  | 'corners'
  | 'center'
  | 'edgeSwap';

export interface MagicPattern {
  id: PatternId;
  title: string;
  shortTitle: string;
  groups: readonly PatternGroup[];
}

export const COLOR_TOKEN_STYLES: Record<
  ColorToken,
  {
    name: string;
    bg: string;
    solid: string;
    text: string;
    solidText: string;
    border: string;
    glow: string;
    pillBg: string;
    pillText: string;
    pillBorder: string;
  }
> = {
  c1: {
    name: 'Cyan Glass',
    bg: 'rgba(34, 211, 238, 0.18)',
    solid: '#22D3EE',
    text: '#ECFEFF',
    solidText: '#07090F',
    border: '#22D3EE',
    glow: '0 0 18px rgba(34, 211, 238, 0.28), inset 0 0 12px rgba(34, 211, 238, 0.12)',
    pillBg: 'rgba(34, 211, 238, 0.14)',
    pillText: '#22D3EE',
    pillBorder: 'rgba(34, 211, 238, 0.55)',
  },
  c2: {
    name: 'Gold Glass',
    bg: 'rgba(250, 204, 21, 0.18)',
    solid: '#FACC15',
    text: '#FEFCE8',
    solidText: '#07090F',
    border: '#FACC15',
    glow: '0 0 18px rgba(250, 204, 21, 0.26), inset 0 0 12px rgba(250, 204, 21, 0.12)',
    pillBg: 'rgba(250, 204, 21, 0.14)',
    pillText: '#FACC15',
    pillBorder: 'rgba(250, 204, 21, 0.55)',
  },
  c3: {
    name: 'Rose Glass',
    bg: 'rgba(244, 63, 94, 0.20)',
    solid: '#FB7185',
    text: '#FFF1F2',
    solidText: '#07090F',
    border: '#FB7185',
    glow: '0 0 18px rgba(251, 113, 133, 0.28), inset 0 0 12px rgba(244, 63, 94, 0.14)',
    pillBg: 'rgba(244, 63, 94, 0.16)',
    pillText: '#FB7185',
    pillBorder: 'rgba(251, 113, 133, 0.55)',
  },
  c4: {
    name: 'Violet Glass',
    bg: 'rgba(168, 85, 247, 0.22)',
    solid: '#C084FC',
    text: '#FAF5FF',
    solidText: '#07090F',
    border: '#C084FC',
    glow: '0 0 18px rgba(192, 132, 252, 0.30), inset 0 0 12px rgba(168, 85, 247, 0.14)',
    pillBg: 'rgba(168, 85, 247, 0.18)',
    pillText: '#C084FC',
    pillBorder: 'rgba(192, 132, 252, 0.6)',
  },
};

export const MAGIC_PATTERNS: readonly MagicPattern[] = [
  {
    id: 'rows',
    title: 'All 4 Rows',
    shortTitle: 'Rows',
    groups: [
      { id: 'row-1', label: 'Row 1', color: 'c1', cells: [[0, 0], [0, 1], [0, 2], [0, 3]] },
      { id: 'row-2', label: 'Row 2', color: 'c2', cells: [[1, 0], [1, 1], [1, 2], [1, 3]] },
      { id: 'row-3', label: 'Row 3', color: 'c3', cells: [[2, 0], [2, 1], [2, 2], [2, 3]] },
      { id: 'row-4', label: 'Row 4', color: 'c4', cells: [[3, 0], [3, 1], [3, 2], [3, 3]] },
    ],
  },
  {
    id: 'cols',
    title: 'All 4 Columns',
    shortTitle: 'Columns',
    groups: [
      { id: 'col-1', label: 'Col 1', color: 'c1', cells: [[0, 0], [1, 0], [2, 0], [3, 0]] },
      { id: 'col-2', label: 'Col 2', color: 'c2', cells: [[0, 1], [1, 1], [2, 1], [3, 1]] },
      { id: 'col-3', label: 'Col 3', color: 'c3', cells: [[0, 2], [1, 2], [2, 2], [3, 2]] },
      { id: 'col-4', label: 'Col 4', color: 'c4', cells: [[0, 3], [1, 3], [2, 3], [3, 3]] },
    ],
  },
  {
    id: 'diagonals',
    title: 'Twin Diagonals',
    shortTitle: 'Diagonals',
    groups: [
      { id: 'diag-main', label: 'Main Diagonal', color: 'c1', cells: [[0, 0], [1, 1], [2, 2], [3, 3]] },
      { id: 'diag-anti', label: 'Anti-Diagonal', color: 'c3', cells: [[0, 3], [1, 2], [2, 1], [3, 0]] },
    ],
  },
  {
    id: 'edges',
    title: 'Split Blocks',
    shortTitle: 'Split Blocks',
    groups: [
      { id: 'edge-left-outer', label: 'Left Outer Pair', color: 'c1', cells: [[0, 0], [0, 1], [3, 0], [3, 1]] },
      { id: 'edge-right-outer', label: 'Right Outer Pair', color: 'c2', cells: [[0, 2], [0, 3], [3, 2], [3, 3]] },
      { id: 'edge-mid-left', label: 'Mid-Left 2×2', color: 'c3', cells: [[1, 0], [1, 1], [2, 0], [2, 1]] },
      { id: 'edge-mid-right', label: 'Mid-Right 2×2', color: 'c4', cells: [[1, 2], [1, 3], [2, 2], [2, 3]] },
    ],
  },
  {
    id: 'quadrants',
    title: 'Four Quadrants',
    shortTitle: 'Quadrants',
    groups: [
      { id: 'quad-tl', label: 'Top-Left', color: 'c1', cells: [[0, 0], [0, 1], [1, 0], [1, 1]] },
      { id: 'quad-tr', label: 'Top-Right', color: 'c2', cells: [[0, 2], [0, 3], [1, 2], [1, 3]] },
      { id: 'quad-bl', label: 'Bottom-Left', color: 'c3', cells: [[2, 0], [2, 1], [3, 0], [3, 1]] },
      { id: 'quad-br', label: 'Bottom-Right', color: 'c4', cells: [[2, 2], [2, 3], [3, 2], [3, 3]] },
    ],
  },
  {
    id: 'midSquares',
    title: 'Mid-Edge Pairs',
    shortTitle: 'Mid-Edges',
    groups: [
      { id: 'mid-tb', label: 'Top & Bottom Mid', color: 'c1', cells: [[0, 1], [0, 2], [3, 1], [3, 2]] },
      { id: 'mid-lr', label: 'Left & Right Mid', color: 'c2', cells: [[1, 0], [2, 0], [1, 3], [2, 3]] },
    ],
  },
  {
    id: 'corners',
    title: 'Four Corners',
    shortTitle: 'Corners',
    groups: [
      { id: 'corners-4', label: 'Corners', color: 'c2', cells: [[0, 0], [0, 3], [3, 0], [3, 3]] },
    ],
  },
  {
    id: 'center',
    title: 'Core 2×2',
    shortTitle: 'Core 2×2',
    groups: [
      { id: 'center-core', label: 'Center Core', color: 'c3', cells: [[1, 1], [1, 2], [2, 1], [2, 2]] },
    ],
  },
  {
    id: 'edgeSwap',
    title: 'Crossed Swaps',
    shortTitle: 'Cross Swaps',
    groups: [
      { id: 'swap-a', label: 'Swap A', color: 'c1', cells: [[0, 1], [1, 0], [2, 3], [3, 2]] },
      { id: 'swap-b', label: 'Swap B', color: 'c4', cells: [[0, 2], [1, 3], [2, 0], [3, 1]] },
    ],
  },
];

/**
 * Evaluates the values and sum for a pattern group on a given 4x4 matrix.
 */
export function evaluateGroup(
  matrix: number[][],
  group: PatternGroup,
): { values: number[]; sum: number } {
  const values = group.cells.map(([r, c]) => matrix[r][c]);
  const sum = values.reduce((acc, v) => acc + v, 0);
  return { values, sum };
}
