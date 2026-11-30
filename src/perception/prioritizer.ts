import type { Detection, Direction, DistanceBand, HazardClass } from './types';

/** Lower number is spoken first. Urgent hazards outrank signs and people. */
export const URGENCY_RANK: Record<HazardClass, number> = {
  stairs: 0,
  curb: 1,
  vehicle: 2,
  obstacle: 3,
  crosswalk: 4,
  door: 5,
  person: 6,
  sign: 7,
  other: 8,
};

export const DEFAULT_COOLDOWN_MS: Record<HazardClass, number> = {
  stairs: 4000,
  curb: 4000,
  vehicle: 4000,
  obstacle: 5000,
  crosswalk: 8000,
  door: 8000,
  person: 8000,
  sign: 12000,
  other: 10000,
};

const DIRECTION_PHRASE: Record<Direction, string> = {
  ahead: 'ahead',
  'slightly-left': 'slightly left',
  left: 'to your left',
  'slightly-right': 'slightly right',
  right: 'to your right',
};

const DISTANCE_PHRASE: Record<DistanceBand, string> = {
  immediate: 'immediately ahead',
  'two-steps': 'about two steps ahead',
  'several-steps': 'several steps ahead',
  far: 'farther ahead',
};

export function phraseDetection(detection: Detection): string {
  const name = detection.label?.trim() || detection.class;
  if (detection.class === 'stairs') {
    return `Stairs, ${DISTANCE_PHRASE[detection.distance]}, ${DIRECTION_PHRASE[detection.direction]}.`;
  }
  if (detection.class === 'sign') {
    const text = detection.label?.trim();
    return text
      ? `Sign ${DIRECTION_PHRASE[detection.direction]}: ${text}.`
      : `A sign, ${DIRECTION_PHRASE[detection.direction]}.`;
  }
  if (detection.class === 'person') {
    return `Person, ${DISTANCE_PHRASE[detection.distance]}, ${DIRECTION_PHRASE[detection.direction]}.`;
  }
  if (detection.class === 'vehicle') {
    return `Vehicle, ${DISTANCE_PHRASE[detection.distance]}, ${DIRECTION_PHRASE[detection.direction]}.`;
  }
  if (detection.class === 'curb') {
    return `Curb, ${DISTANCE_PHRASE[detection.distance]}, ${DIRECTION_PHRASE[detection.direction]}.`;
  }
  if (detection.class === 'obstacle') {
    return `Obstacle ${DIRECTION_PHRASE[detection.direction]}, ${DISTANCE_PHRASE[detection.distance]}.`;
  }
  if (detection.class === 'door') {
    return `Door, ${DIRECTION_PHRASE[detection.direction]}, ${DISTANCE_PHRASE[detection.distance]}.`;
  }
  if (detection.class === 'crosswalk') {
    return `Crosswalk, ${DISTANCE_PHRASE[detection.distance]}, ${DIRECTION_PHRASE[detection.direction]}.`;
  }
  return `${name}, ${DISTANCE_PHRASE[detection.distance]}, ${DIRECTION_PHRASE[detection.direction]}.`;
}

export function hapticUrgency(detection: Detection): 'high' | 'medium' | 'low' {
  const rank = URGENCY_RANK[detection.class];
  if (rank <= 3 && detection.distance !== 'far') return 'high';
  if (rank <= 5) return 'medium';
  return 'low';
}

export function sortByUrgency(detections: Detection[]): Detection[] {
  return [...detections].sort((a, b) => {
    const rank = URGENCY_RANK[a.class] - URGENCY_RANK[b.class];
    if (rank !== 0) return rank;
    const distOrder: DistanceBand[] = ['immediate', 'two-steps', 'several-steps', 'far'];
    return distOrder.indexOf(a.distance) - distOrder.indexOf(b.distance);
  });
}

export type CooldownBook = Record<string, number>;

function cooldownKey(detection: Detection): string {
  return `${detection.class}:${detection.direction}`;
}

/**
 * Keep detections that are not still in cooldown and are over a confidence floor.
 * Updates the book in place for entries that are spoken.
 */
export function filterForSpeech(
  detections: Detection[],
  book: CooldownBook,
  now: number,
  options?: { minConfidence?: number; cooldowns?: Partial<Record<HazardClass, number>> },
): Detection[] {
  const minConfidence = options?.minConfidence ?? 0.4;
  const cooldowns = { ...DEFAULT_COOLDOWN_MS, ...options?.cooldowns };
  const chosen: Detection[] = [];
  for (const detection of sortByUrgency(detections)) {
    if (detection.confidence < minConfidence) continue;
    const key = cooldownKey(detection);
    const until = book[key] ?? 0;
    if (now < until) continue;
    book[key] = now + cooldowns[detection.class];
    chosen.push(detection);
  }
  return chosen;
}

export function announceList(detections: Detection[], limit = 2): string {
  const top = detections.slice(0, limit).map(phraseDetection);
  return top.join(' ');
}
