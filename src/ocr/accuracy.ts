/** Character accuracy against a known label (1 - normalized Levenshtein). */
export function levenshtein(a: string, b: string): number {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const dp: number[] = new Array(rows * cols).fill(0);
  const at = (r: number, c: number) => r * cols + c;
  for (let r = 0; r < rows; r += 1) dp[at(r, 0)] = r;
  for (let c = 0; c < cols; c += 1) dp[at(0, c)] = c;
  for (let r = 1; r < rows; r += 1) {
    for (let c = 1; c < cols; c += 1) {
      const cost = a[r - 1] === b[c - 1] ? 0 : 1;
      dp[at(r, c)] = Math.min(dp[at(r - 1, c)] + 1, dp[at(r, c - 1)] + 1, dp[at(r - 1, c - 1)] + cost);
    }
  }
  return dp[at(rows - 1, cols - 1)];
}

export function normalizeText(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

export function characterAccuracy(expected: string, actual: string): number {
  const a = normalizeText(expected);
  const b = normalizeText(actual);
  if (a.length === 0 && b.length === 0) return 1;
  const dist = levenshtein(a, b);
  return 1 - dist / Math.max(a.length, b.length, 1);
}

export const HIGH_CONTRAST_THRESHOLD = 0.9;
export const LOW_CONTRAST_THRESHOLD = 0.4;
