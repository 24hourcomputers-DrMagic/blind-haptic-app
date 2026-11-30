import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { packChecksum, verifyPackChecksum } from './checksum';
import { validateLessonPack, type LessonPack } from './schema';

const packPath = join(dirname(fileURLToPath(import.meta.url)), '../../assets/packs/braille-starter-v1.json');

describe('lesson pack validator and bundled starter pack', () => {
  it('accepts a voice-navigable pack and rejects an incomplete one', () => {
    const valid = validateLessonPack({
      id: 'demo',
      version: '1.0.0',
      title: 'Demo',
      language: 'en',
      ageRange: { min: 5, max: 10 },
      voiceNavigable: true,
      items: [{ id: 'a', spoken: 'Letter A', print: 'A', voiceNavigable: true }],
    });
    expect(valid.ok).toBe(true);

    const invalid = validateLessonPack({ title: 'Nope', items: [] });
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) expect(invalid.errors.length).toBeGreaterThan(0);
  });

  it('loads the bundled Braille starter pack offline and verifies its checksum', () => {
    const pack = JSON.parse(readFileSync(packPath, 'utf8')) as LessonPack;
    const result = validateLessonPack(pack);
    expect(result.ok).toBe(true);
    expect(pack.items.length).toBeGreaterThanOrEqual(26 + 10);
    expect(pack.items.some((item) => item.id.startsWith('g2-'))).toBe(true);
    expect(pack.checksum).toBe(packChecksum(pack));
    expect(verifyPackChecksum(pack)).toBe(true);
    const tampered = { ...pack, title: 'Changed' };
    expect(verifyPackChecksum(tampered)).toBe(false);
  });
});
