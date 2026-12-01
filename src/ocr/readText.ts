export type OcrResult = { ok: true; text: string } | { ok: false; reason: 'no-text' | 'failed' | 'offline' };

export type OcrEngine = (image: { path?: string; dataUrl?: string; hint?: string }) => Promise<OcrResult>;

export function announceOcr(result: OcrResult): string {
  if (!result.ok) {
    if (result.reason === 'no-text') return 'No text found.';
    if (result.reason === 'offline') return 'You appear to be offline. I cannot load the reader until you are back online.';
    return 'I could not read the text. Try holding the camera steadier, or press again to retry.';
  }
  const text = result.text.trim();
  if (!text) return 'No text found.';
  return text;
}

export function parseEngineText(raw: string | null | undefined): OcrResult {
  const text = (raw ?? '').replace(/\s+/g, ' ').trim();
  if (!text) return { ok: false, reason: 'no-text' };
  return { ok: true, text };
}
