import type { Letter, QuadrantIndex } from '../types';
import { LETTERS } from '../types';

export type LetterGroup = {
  id: string;
  quadrant: QuadrantIndex;
  letters: Letter[];
  textureLabel: string;
  positionLabel: string;
  spokenName: string;
};

export const LETTER_GROUPS: LetterGroup[] = [
  {
    id: 'abc',
    quadrant: 1,
    letters: ['A', 'B', 'C'],
    textureLabel: 'smooth',
    positionLabel: 'top left, quadrant one',
    spokenName: 'letters A B C',
  },
  {
    id: 'def',
    quadrant: 2,
    letters: ['D', 'E', 'F'],
    textureLabel: 'ridged',
    positionLabel: 'top, second from the left, quadrant two',
    spokenName: 'letters D E F',
  },
  {
    id: 'ghi',
    quadrant: 3,
    letters: ['G', 'H', 'I'],
    textureLabel: 'dotted',
    positionLabel: 'top, second from the right, quadrant three',
    spokenName: 'letters G H I',
  },
  {
    id: 'jkl',
    quadrant: 4,
    letters: ['J', 'K', 'L'],
    textureLabel: 'grooved',
    positionLabel: 'top right, quadrant four',
    spokenName: 'letters J K L',
  },
  {
    id: 'mno',
    quadrant: 5,
    letters: ['M', 'N', 'O'],
    textureLabel: 'bumpy',
    positionLabel: 'bottom left, quadrant five',
    spokenName: 'letters M N O',
  },
  {
    id: 'pqr',
    quadrant: 6,
    letters: ['P', 'Q', 'R'],
    textureLabel: 'woven',
    positionLabel: 'bottom, second from the left, quadrant six',
    spokenName: 'letters P Q R',
  },
  {
    id: 'stuv',
    quadrant: 7,
    letters: ['S', 'T', 'U', 'V'],
    textureLabel: 'sandy',
    positionLabel: 'bottom, second from the right, quadrant seven',
    spokenName: 'letters S T U V',
  },
  {
    id: 'wxyz',
    quadrant: 8,
    letters: ['W', 'X', 'Y', 'Z'],
    textureLabel: 'ribbed',
    positionLabel: 'bottom right, quadrant eight',
    spokenName: 'letters W X Y Z',
  },
];

export function getGroup(groupId: string): LetterGroup | undefined {
  return LETTER_GROUPS.find((group) => group.id === groupId);
}

export function getGroupByQuadrant(quadrant: QuadrantIndex): LetterGroup {
  const group = LETTER_GROUPS.find((item) => item.quadrant === quadrant);
  if (!group) {
    throw new Error(`No letter group for quadrant ${quadrant}`);
  }
  return group;
}

export function groupAnnouncement(group: LetterGroup): string {
  return `${group.positionLabel}, ${group.textureLabel}, ${group.spokenName}`;
}

export function allGroupedLetters(): Letter[] {
  return LETTER_GROUPS.flatMap((group) => group.letters);
}

export type LessonQuestion = {
  id: string;
  groupId: string;
  playedLetter: Letter;
  promptLetter: Letter;
  isYes: boolean;
  spokenPrompt: string;
};

export type Rng = () => number;

export type LessonSession = {
  groupId: string;
  current: LessonQuestion | null;
  asked: number;
  correct: number;
  incorrect: number;
  skipped: number;
  recentPromptKeys: string[];
  mastered: boolean;
};

export const MASTERY_CORRECT = 4;

function pick<T>(items: T[], rng: Rng): T {
  const index = Math.min(items.length - 1, Math.floor(rng() * items.length));
  return items[index];
}

function promptKey(question: Pick<LessonQuestion, 'playedLetter' | 'promptLetter'>): string {
  return `${question.playedLetter}:${question.promptLetter}`;
}

export function createQuestion(
  group: LetterGroup,
  rng: Rng,
  avoid: string[] = [],
): LessonQuestion {
  const letters = group.letters;
  let playedLetter = pick(letters, rng);
  let isYes = rng() < 0.5;
  let promptLetter: Letter = isYes
    ? playedLetter
    : pick(letters.filter((letter) => letter !== playedLetter), rng);
  if (!isYes && letters.length === 1) {
    isYes = true;
    promptLetter = playedLetter;
  }
  let question: LessonQuestion = {
    id: `${group.id}-${playedLetter}-${promptLetter}-${Math.floor(rng() * 1e9)}`,
    groupId: group.id,
    playedLetter,
    promptLetter,
    isYes,
    spokenPrompt: `Is this the letter ${promptLetter}?`,
  };
  const key = promptKey(question);
  if (avoid.includes(key) && letters.length > 1) {
    // Try one flip so we don't immediately repeat the same pair.
    isYes = !isYes;
    playedLetter = isYes
      ? promptLetter
      : pick(letters.filter((letter) => letter !== promptLetter), rng);
    question = {
      id: `${group.id}-${playedLetter}-${promptLetter}-${Math.floor(rng() * 1e9)}`,
      groupId: group.id,
      playedLetter,
      promptLetter,
      isYes,
      spokenPrompt: `Is this the letter ${promptLetter}?`,
    };
  }
  return question;
}

export function startSession(groupId: string, rng: Rng): LessonSession {
  const group = getGroup(groupId);
  if (!group) {
    throw new Error(`Unknown group ${groupId}`);
  }
  const current = createQuestion(group, rng);
  return {
    groupId,
    current,
    asked: 0,
    correct: 0,
    incorrect: 0,
    skipped: 0,
    recentPromptKeys: [promptKey(current)],
    mastered: false,
  };
}

export type AnswerResult = {
  session: LessonSession;
  correct: boolean;
  spoken: string;
};

function withMastery(session: LessonSession): LessonSession {
  return { ...session, mastered: session.correct >= MASTERY_CORRECT };
}

export function answerYes(session: LessonSession): AnswerResult {
  return grade(session, true);
}

export function answerNo(session: LessonSession): AnswerResult {
  return grade(session, false);
}

function grade(session: LessonSession, saidYes: boolean): AnswerResult {
  if (!session.current) {
    return {
      session,
      correct: false,
      spoken: 'There is no question to answer. Say next for a new question.',
    };
  }
  const correct = saidYes === session.current.isYes;
  const letter = session.current.playedLetter;
  const next: LessonSession = withMastery({
    ...session,
    asked: session.asked + 1,
    correct: session.correct + (correct ? 1 : 0),
    incorrect: session.incorrect + (correct ? 0 : 1),
    current: session.current,
  });
  if (correct) {
    const mastery = next.mastered && !session.mastered
      ? ` You have four correct answers in the ${session.groupId.toUpperCase()} group. Nice work.`
      : '';
    return {
      session: next,
      correct: true,
      spoken: `Yes, that was the letter ${letter}.${mastery} Say next for another question, or skip, or go back.`,
    };
  }
  const truth = session.current.isYes ? 'yes' : 'no';
  return {
    session: next,
    correct: false,
    spoken: `That was the letter ${letter}, so the answer was ${truth}. Say next, skip, or repeat.`,
  };
}

export function nextQuestion(session: LessonSession, rng: Rng): LessonSession {
  const group = getGroup(session.groupId);
  if (!group) {
    throw new Error(`Unknown group ${session.groupId}`);
  }
  const current = createQuestion(group, rng, session.recentPromptKeys.slice(-3));
  return {
    ...session,
    current,
    recentPromptKeys: [...session.recentPromptKeys, promptKey(current)].slice(-8),
  };
}

export function skipQuestion(session: LessonSession, rng: Rng): {
  session: LessonSession;
  spoken: string;
} {
  const skipped: LessonSession = {
    ...session,
    skipped: session.skipped + 1,
  };
  const moved = nextQuestion(skipped, rng);
  const skippedLetter = session.current?.playedLetter;
  const spoken = skippedLetter
    ? `Skipped. That one was the letter ${skippedLetter}. Here is the next question.`
    : 'Skipped. Here is the next question.';
  return { session: moved, spoken };
}

export function sessionSummary(session: LessonSession): string {
  return `In this group you have ${session.correct} correct, ${session.incorrect} incorrect, and ${session.skipped} skipped, out of ${session.asked} answered.`;
}

export function assertCurriculumComplete(): { ok: true } | { ok: false; missing: Letter[] } {
  const grouped = new Set(allGroupedLetters());
  const missing = LETTERS.filter((letter) => !grouped.has(letter));
  return missing.length === 0 ? { ok: true } : { ok: false, missing };
}
