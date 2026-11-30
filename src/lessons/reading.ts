export type ReadingWord = {
  id: string;
  text: string;
};

export type ReadingPassage = {
  id: string;
  title: string;
  words: ReadingWord[];
};

function wordsFrom(text: string, prefix: string): ReadingWord[] {
  return text.split(/\s+/).filter(Boolean).map((text, index) => ({
    id: `${prefix}-${index}`,
    text,
  }));
}

export const READING_PASSAGES: ReadingPassage[] = [
  {
    id: 'cat',
    title: 'Short practice',
    words: wordsFrom('The cat sat on the mat. A big dog ran to the park.', 'cat'),
  },
  {
    id: 'hello',
    title: 'A greeting',
    words: wordsFrom('Hello friend. I am glad you are here today.', 'hello'),
  },
];
