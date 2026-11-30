import type { QuadrantIndex } from '../types';
import type { Rng } from './alphabet';

export type Phrase = {
  id: string;
  text: string;
  spoken: string;
};

export type PhraseGroup = {
  id: string;
  quadrant: QuadrantIndex;
  phrases: Phrase[];
  textureLabel: string;
  positionLabel: string;
  spokenName: string;
};

/** Bundled, offline phrase lessons — short, useful spoken lines. */
export const PHRASE_GROUPS: PhraseGroup[] = [
  {
    id: 'greetings',
    quadrant: 1,
    textureLabel: 'smooth',
    positionLabel: 'top left, quadrant one',
    spokenName: 'greeting phrases',
    phrases: [
      { id: 'hello', text: 'Hello', spoken: 'Hello' },
      { id: 'hi-there', text: 'Hi there', spoken: 'Hi there' },
      { id: 'good-morning', text: 'Good morning', spoken: 'Good morning' },
    ],
  },
  {
    id: 'courtesy',
    quadrant: 2,
    textureLabel: 'ridged',
    positionLabel: 'top, second from the left, quadrant two',
    spokenName: 'courtesy phrases',
    phrases: [
      { id: 'please', text: 'Please', spoken: 'Please' },
      { id: 'thank-you', text: 'Thank you', spoken: 'Thank you' },
      { id: 'youre-welcome', text: "You're welcome", spoken: "You're welcome" },
    ],
  },
  {
    id: 'needs',
    quadrant: 3,
    textureLabel: 'dotted',
    positionLabel: 'top, second from the right, quadrant three',
    spokenName: 'everyday need phrases',
    phrases: [
      { id: 'help-please', text: 'Help please', spoken: 'Help please' },
      { id: 'i-am-hungry', text: 'I am hungry', spoken: 'I am hungry' },
      { id: 'i-need-a-break', text: 'I need a break', spoken: 'I need a break' },
    ],
  },
];

export type PhraseQuestion = {
  id: string;
  groupId: string;
  played: Phrase;
  prompt: Phrase;
  isYes: boolean;
  spokenPrompt: string;
};

function pick<T>(items: T[], rng: Rng): T {
  const index = Math.min(items.length - 1, Math.floor(rng() * items.length));
  return items[index];
}

export function getPhraseGroup(groupId: string): PhraseGroup | undefined {
  return PHRASE_GROUPS.find((group) => group.id === groupId);
}

export function createPhraseQuestion(group: PhraseGroup, rng: Rng): PhraseQuestion {
  const played = pick(group.phrases, rng);
  const isYes = rng() < 0.5;
  const prompt = isYes
    ? played
    : pick(group.phrases.filter((phrase) => phrase.id !== played.id), rng);
  return {
    id: `${group.id}-${played.id}-${prompt.id}-${Math.floor(rng() * 1e9)}`,
    groupId: group.id,
    played,
    prompt,
    isYes,
    spokenPrompt: `Is this the phrase: ${prompt.spoken}?`,
  };
}
