import type { Rng } from '../lessons/alphabet';

export type MathGateQuestion = {
  a: number;
  b: number;
  op: 'plus' | 'minus';
  answer: number;
  spoken: string;
  written: string;
};

export function makeMathGate(rng: Rng): MathGateQuestion {
  const op: 'plus' | 'minus' = rng() < 0.5 ? 'plus' : 'minus';
  let a = 1 + Math.floor(rng() * 9);
  let b = 1 + Math.floor(rng() * 9);
  if (op === 'minus' && b > a) {
    const swap = a;
    a = b;
    b = swap;
  }
  const answer = op === 'plus' ? a + b : a - b;
  const spoken =
    op === 'plus'
      ? `What is ${a} plus ${b}?`
      : `What is ${a} minus ${b}?`;
  return { a, b, op, answer, spoken, written: `${a} ${op} ${b}` };
}

/** Accept numerals or simple spoken number words for 0-18. */
const NUMBER_WORDS: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7,
  eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13,
  fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18,
};

export function parseGateAnswer(raw: string): number | null {
  const text = raw.toLowerCase().replace(/[^\w\s-]/g, ' ').trim();
  if (!text) return null;
  const direct = text.match(/-?\d+/);
  if (direct) {
    return Number.parseInt(direct[0], 10);
  }
  if (text in NUMBER_WORDS) {
    return NUMBER_WORDS[text];
  }
  return null;
}

export function checkGateAnswer(question: MathGateQuestion, raw: string): boolean {
  const value = parseGateAnswer(raw);
  return value !== null && value === question.answer;
}
