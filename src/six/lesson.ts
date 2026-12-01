import { LETTERS } from '../types';
import { DIGITS } from '../types';
import { PHRASE_GROUPS } from '../lessons/phrases';

export type Track = 'letters' | 'numbers' | 'phrases';

export type LessonItem = {
  id: string;
  spokenName: string;
  print: string;
  kind: Track;
};

export type Quiz = {
  played: LessonItem;
  prompt: LessonItem;
  isYes: boolean;
  spokenPrompt: string;
};

export type LessonState = {
  track: Track | null;
  index: number;
  item: LessonItem | null;
  quiz: Quiz | null;
  lastSpoken: string;
};

export type Rng = () => number;

export function trackItems(track: Track): LessonItem[] {
  if (track === 'letters') {
    return LETTERS.map((letter) => ({
      id: `letter-${letter}`,
      spokenName: `the letter ${letter}`,
      print: letter,
      kind: 'letters',
    }));
  }
  if (track === 'numbers') {
    return DIGITS.map((digit) => ({
      id: `digit-${digit}`,
      spokenName: `the number ${digit}`,
      print: digit,
      kind: 'numbers',
    }));
  }
  return PHRASE_GROUPS.flatMap((group) =>
    group.phrases.map((phrase) => ({
      id: phrase.id,
      spokenName: `the phrase ${phrase.spoken}`,
      print: phrase.text,
      kind: 'phrases' as const,
    })),
  );
}

export function startLesson(): LessonState {
  return { track: null, index: 0, item: null, quiz: null, lastSpoken: '' };
}

function itemAt(track: Track, index: number): { item: LessonItem; index: number } {
  const items = trackItems(track);
  const safe = ((index % items.length) + items.length) % items.length;
  return { item: items[safe], index: safe };
}

function teachSpeech(item: LessonItem): string {
  return `This is ${item.spokenName}. Touch Repeat to hear it again. Touch ${item.kind === 'letters' ? 'Letters' : item.kind === 'numbers' ? 'Numbers' : 'Phrases'} again for the next one, or touch Yes if you know it and want the next one.`;
}

export function openTrack(state: LessonState, track: Track, rng: Rng = Math.random): LessonState {
  if (state.track === track && state.item) {
    return nextItem(state, rng);
  }
  const { item, index } = itemAt(track, 0);
  const lastSpoken = teachSpeech(item);
  return { track, index, item, quiz: null, lastSpoken };
}

export function nextItem(state: LessonState, rng: Rng = Math.random): LessonState {
  if (!state.track) {
    return { ...state, lastSpoken: 'Touch Letters, Numbers, or Phrases twice to start learning.' };
  }
  // Every third advance becomes a yes/no question so Yes is meaningful,
  // without adding a new screen.
  const following = itemAt(state.track, state.index + 1);
  if (rng() < 0.3 && state.item) {
    return makeQuiz(state.track, following.index, rng);
  }
  const lastSpoken = teachSpeech(following.item);
  return { track: state.track, index: following.index, item: following.item, quiz: null, lastSpoken };
}

export function makeQuiz(track: Track, index: number, rng: Rng): LessonState {
  const items = trackItems(track);
  const { item: played, index: safe } = itemAt(track, index);
  const isYes = rng() < 0.5;
  const others = items.filter((item) => item.id !== played.id);
  const prompt = isYes ? played : others[Math.floor(rng() * others.length)] ?? played;
  const spokenPrompt = `Is this ${prompt.spokenName}? Touch Yes if it is, or say no. Touch Repeat to hear it again.`;
  return {
    track,
    index: safe,
    item: played,
    quiz: { played, prompt, isYes, spokenPrompt },
    lastSpoken: spokenPrompt,
  };
}

export function repeat(state: LessonState): LessonState {
  if (state.quiz) {
    return { ...state, lastSpoken: state.quiz.spokenPrompt };
  }
  if (state.item) {
    return { ...state, lastSpoken: teachSpeech(state.item) };
  }
  return { ...state, lastSpoken: 'Nothing to repeat yet. Touch Letters, Numbers, or Phrases twice to start.' };
}

export function answerYes(state: LessonState, rng: Rng = Math.random): LessonState {
  if (state.quiz) {
    const correct = state.quiz.isYes;
    const fact = `That was ${state.quiz.played.spokenName}.`;
    const next = nextItem({ ...state, quiz: null }, rng);
    return {
      ...next,
      lastSpoken: correct
        ? `Yes. ${fact} ${next.lastSpoken}`
        : `No. ${fact} ${next.lastSpoken}`,
    };
  }
  if (state.item) {
    return nextItem(state, rng);
  }
  return { ...state, lastSpoken: 'Start with Letters, Numbers, or Phrases first.' };
}

export function answerNo(state: LessonState, rng: Rng = Math.random): LessonState {
  if (state.quiz) {
    const correct = !state.quiz.isYes;
    const fact = `That was ${state.quiz.played.spokenName}.`;
    const next = nextItem({ ...state, quiz: null }, rng);
    return {
      ...next,
      lastSpoken: correct
        ? `Yes, it was not ${state.quiz.prompt.spokenName}. ${fact} ${next.lastSpoken}`
        : `It was ${state.quiz.played.spokenName}, so the answer was yes. ${next.lastSpoken}`,
    };
  }
  return { ...state, lastSpoken: state.lastSpoken || 'There is no question right now. Touch Letters, Numbers, or Phrases to learn.' };
}

export function helpSpeech(state: LessonState, layoutHelp: string): string {
  if (state.quiz) {
    return `${layoutHelp} Right now I asked: ${state.quiz.spokenPrompt}`;
  }
  if (state.item) {
    return `${layoutHelp} Right now you are learning ${state.item.spokenName}.`;
  }
  return layoutHelp;
}
