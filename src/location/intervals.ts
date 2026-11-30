/** Selectable automatic location read-out intervals. */
export const LOCATION_INTERVALS = {
  off: 0,
  '30s': 30_000,
  '60s': 60_000,
  '2m': 120_000,
  '5m': 300_000,
  '10m': 600_000,
} as const;

export type LocationIntervalId = keyof typeof LOCATION_INTERVALS;

export const LOCATION_INTERVAL_IDS = Object.keys(LOCATION_INTERVALS) as LocationIntervalId[];

export const LOCATION_INTERVAL_LABELS: Record<LocationIntervalId, string> = {
  off: 'off',
  '30s': '30 seconds',
  '60s': '60 seconds',
  '2m': 'two minutes',
  '5m': 'five minutes',
  '10m': 'ten minutes',
};

export function intervalMs(id: LocationIntervalId): number {
  return LOCATION_INTERVALS[id];
}

export function spokenIntervalLabel(id: LocationIntervalId): string {
  if (id === 'off') {
    return 'Location updates are off.';
  }
  return `Location updates are set to every ${LOCATION_INTERVAL_LABELS[id]}.`;
}

/**
 * Parse commands such as "set location updates to two minutes"
 * or "turn off location updates". Returns null if the utterance
 * is not a location-interval command.
 */
export function parseLocationIntervalCommand(raw: string): LocationIntervalId | null {
  const text = raw.toLowerCase().replace(/[^\w\s]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!text) return null;

  const off =
    /^(turn off|stop|disable) (the )?(location updates|location read ?outs?)$/.test(text) ||
    /^(location updates|location read ?outs?) off$/.test(text) ||
    /^set location updates to off$/.test(text);
  if (off) return 'off';

  const match = text.match(
    /(?:set |change )?(?:location updates|location read ?outs?|updates)(?: to| every)? (.+)$/,
  );
  if (!match) {
    const every = text.match(/^every (.+)$/);
    if (!every) return null;
    return parseIntervalPhrase(every[1]);
  }
  return parseIntervalPhrase(match[1]);
}

export function parseIntervalPhrase(phrase: string): LocationIntervalId | null {
  const value = phrase.replace(/^to /, '').trim();
  if (value === 'off' || value === 'zero') return 'off';
  if (/^(30|thirty) sec(ond)?s?$/.test(value)) return '30s';
  if (/^(60|sixty|one minute|1 minute|a minute)( seconds?)?$/.test(value)) return '60s';
  if (/^(2|two) min(ute)?s?$/.test(value)) return '2m';
  if (/^(5|five) min(ute)?s?$/.test(value)) return '5m';
  if (/^(10|ten) min(ute)?s?$/.test(value)) return '10m';
  return null;
}
