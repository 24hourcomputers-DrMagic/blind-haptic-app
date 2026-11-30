export type LessonPackItem = {
  id: string;
  spoken: string;
  print: string;
  braille?: string;
  hapticHint?: string;
  /** Required so every item is fully voice-navigable. */
  voiceNavigable: true;
};

export type LessonPack = {
  id: string;
  version: string;
  title: string;
  language: string;
  ageRange: { min: number; max: number };
  items: LessonPackItem[];
  voiceNavigable: true;
  checksum?: string;
};

export type PackValidation =
  | { ok: true; pack: LessonPack }
  | { ok: false; errors: string[] };

export function validateLessonPack(input: unknown): PackValidation {
  const errors: string[] = [];
  if (!input || typeof input !== 'object') {
    return { ok: false, errors: ['Pack must be an object'] };
  }
  const pack = input as Partial<LessonPack>;
  if (!pack.id || typeof pack.id !== 'string') errors.push('Missing id');
  if (!pack.version || typeof pack.version !== 'string') errors.push('Missing version');
  if (!pack.title || typeof pack.title !== 'string') errors.push('Missing title');
  if (!pack.language || typeof pack.language !== 'string') errors.push('Missing language');
  if (!pack.ageRange || typeof pack.ageRange.min !== 'number' || typeof pack.ageRange.max !== 'number') {
    errors.push('Missing age range');
  }
  if (pack.voiceNavigable !== true) errors.push('Pack must be fully voice-navigable');
  if (!Array.isArray(pack.items) || pack.items.length === 0) {
    errors.push('Pack must include at least one item');
  } else {
    pack.items.forEach((item, index) => {
      if (!item?.id || !item.spoken || !item.print) {
        errors.push(`Item ${index} needs id, spoken text, and print text`);
      }
      if (item && item.voiceNavigable !== true) {
        errors.push(`Item ${item.id ?? index} is not marked voice-navigable`);
      }
    });
  }
  if (errors.length) return { ok: false, errors };
  return { ok: true, pack: pack as LessonPack };
}
