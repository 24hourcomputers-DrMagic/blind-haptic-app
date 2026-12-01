/**
 * Full-screen 2×3 hit map. Every point on the display belongs to
 * exactly one of six quadrants. There are no gaps, margins, or dead zones.
 *
 * Layout (row-major):
 *   1 Letters    2 Numbers    3 Phrases
 *   4 Repeat     5 Yes        6 Help
 */
export type SixId = 1 | 2 | 3 | 4 | 5 | 6;

export const SIX_COLUMNS = 3;
export const SIX_ROWS = 2;

/** Inclusive of left/top edges; the right and bottom edges belong to the last cell. */
export function quadrantAt(
  x: number,
  y: number,
  width: number,
  height: number,
): SixId {
  if (!(width > 0) || !(height > 0)) {
    return 1;
  }
  const clampedX = Math.min(width, Math.max(0, x));
  const clampedY = Math.min(height, Math.max(0, y));
  const col =
    clampedX >= width ? SIX_COLUMNS - 1 : Math.floor((clampedX / width) * SIX_COLUMNS);
  const row =
    clampedY >= height ? SIX_ROWS - 1 : Math.floor((clampedY / height) * SIX_ROWS);
  const safeCol = Math.min(SIX_COLUMNS - 1, Math.max(0, col));
  const safeRow = Math.min(SIX_ROWS - 1, Math.max(0, row));
  return (safeRow * SIX_COLUMNS + safeCol + 1) as SixId;
}

export function quadrantFrame(
  id: SixId,
  width: number,
  height: number,
): { x: number; y: number; width: number; height: number } {
  const col = (id - 1) % SIX_COLUMNS;
  const row = Math.floor((id - 1) / SIX_COLUMNS);
  const x = (width * col) / SIX_COLUMNS;
  const y = (height * row) / SIX_ROWS;
  const nextX = (width * (col + 1)) / SIX_COLUMNS;
  const nextY = (height * (row + 1)) / SIX_ROWS;
  return { x, y, width: nextX - x, height: nextY - y };
}
