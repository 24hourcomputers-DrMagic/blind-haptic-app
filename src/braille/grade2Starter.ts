/**
 * A small Grade 2 (contracted) starter set for bundled lessons.
 * This is not a complete literary Braille contraction table.
 */
export const GRADE2_STARTER: Record<string, { cells: string; spoken: string; dots: number[][] }> = {
  and: { cells: '⠯', spoken: 'and', dots: [[1, 2, 3, 4, 6]] },
  for: { cells: '⠿', spoken: 'for', dots: [[1, 2, 3, 4, 5, 6]] },
  of: { cells: '⠷', spoken: 'of', dots: [[1, 2, 3, 5, 6]] },
  the: { cells: '⠮', spoken: 'the', dots: [[2, 3, 4, 6]] },
  with: { cells: '⠾', spoken: 'with', dots: [[2, 3, 4, 5, 6]] },
  child: { cells: '⠡', spoken: 'child', dots: [[1, 6]] },
  shall: { cells: '⠩', spoken: 'shall', dots: [[1, 4, 6]] },
  this: { cells: '⠹', spoken: 'this', dots: [[1, 4, 5, 6]] },
  which: { cells: '⠱', spoken: 'which', dots: [[1, 5, 6]] },
  out: { cells: '⠳', spoken: 'out', dots: [[1, 2, 5, 6]] },
  still: { cells: '⠌', spoken: 'still', dots: [[3, 4]] },
};
