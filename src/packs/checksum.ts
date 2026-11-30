import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js';

import type { LessonPack } from './schema';

export function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableStringify(item)).join(',')}]`;
  }
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record).sort();
  const body = keys
    .map((key) => `${JSON.stringify(key)}:${stableStringify(record[key])}`)
    .join(',');
  return `{${body}}`;
}

export function packChecksum(pack: LessonPack): string {
  const { checksum: _ignored, ...rest } = pack;
  return bytesToHex(sha256(utf8ToBytes(stableStringify(rest))));
}

export function verifyPackChecksum(pack: LessonPack): boolean {
  if (!pack.checksum) return false;
  return packChecksum(pack) === pack.checksum;
}
