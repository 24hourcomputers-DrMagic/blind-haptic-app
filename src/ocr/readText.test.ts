import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { HIGH_CONTRAST_THRESHOLD, LOW_CONTRAST_THRESHOLD, characterAccuracy } from './accuracy';
import { announceOcr, parseEngineText } from './readText';
import samples from './samples.json';

const here = dirname(fileURLToPath(import.meta.url));

describe('OCR helpers', () => {
  it('announces no text found, failures, and successful text', () => {
    expect(announceOcr({ ok: false, reason: 'no-text' })).toBe('No text found.');
    expect(announceOcr({ ok: false, reason: 'failed' })).toMatch(/could not read/i);
    expect(announceOcr({ ok: true, text: 'EXIT' })).toBe('EXIT');
    expect(parseEngineText('  MENU  ')).toEqual({ ok: true, text: 'MENU' });
    expect(parseEngineText('')).toEqual({ ok: false, reason: 'no-text' });
  });

  it('measures character accuracy honestly', () => {
    expect(characterAccuracy('EXIT', 'EXIT')).toBe(1);
    expect(characterAccuracy('EXIT', 'EXI')).toBeCloseTo(1 - 1 / 4, 5);
  });
});

describe('Tesseract accuracy on generated sign images', () => {
  it('reports per-image character accuracy and meets the clean-image threshold', () => {
    const results: { id: string; expected: string; actual: string; accuracy: number; kind: string }[] = [];
    for (const sample of samples) {
      const image = resolve(here, sample.file);
      const out = `/tmp/hl-ocr-${sample.id}`;
      execFileSync('tesseract', [image, out, '-l', 'eng', '--psm', '7'], { stdio: 'pipe' });
      const actual = readFileSync(`${out}.txt`, 'utf8');
      const accuracy = characterAccuracy(sample.expected ?? sample.text, actual);
      results.push({
        id: sample.id,
        expected: sample.text,
        actual: actual.trim(),
        accuracy,
        kind: (sample as { kind?: string }).kind ?? 'clean',
      });
    }
    // Keep the measured numbers in the assertion message so the report can quote them.
    const summary = results.map((r) => `${r.id}:${(r.accuracy * 100).toFixed(1)}%`).join(', ');
    const clean = results.filter((r) => r.kind === 'clean');
    for (const result of clean) {
      expect(result.accuracy, `${result.id} ${summary}`).toBeGreaterThanOrEqual(HIGH_CONTRAST_THRESHOLD);
    }
    for (const result of results) {
      expect(result.accuracy, `${result.id} ${summary}`).toBeGreaterThanOrEqual(LOW_CONTRAST_THRESHOLD);
    }
    expect(results.length).toBeGreaterThanOrEqual(6);
    // eslint-disable-next-line no-console
    console.log('OCR accuracy (generated images, tesseract CLI):', summary);
  });
});
