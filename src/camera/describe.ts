/** Lightweight on-device frame hints. No cloud, no secret keys. */
export type FrameStats = {
  width: number;
  height: number;
  /** 0–1 average luminance. */
  brightness: number;
  /** 0–1 mean absolute difference vs the previous frame. */
  motion: number;
  /** Rough warm/cool balance, -1 cool to 1 warm. */
  warmth: number;
};

export type DescriptionPolicy = {
  minIntervalMs: number;
  changeThreshold: number;
  lastSpoken: string;
  lastAt: number;
};

export function startPolicy(): DescriptionPolicy {
  return { minIntervalMs: 2500, changeThreshold: 0.08, lastSpoken: '', lastAt: 0 };
}

export function downscaleSize(width: number, height: number, maxEdge = 160): { width: number; height: number } {
  const edge = Math.max(width, height, 1);
  if (edge <= maxEdge) return { width, height };
  const scale = maxEdge / edge;
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

export function adaptiveInterval(lastDetectMs: number, base = 2500): number {
  if (lastDetectMs > 200) return Math.min(5000, base + lastDetectMs * 2);
  if (lastDetectMs < 40) return Math.max(800, base * 0.7);
  return base;
}

export function describeStats(stats: FrameStats, mode: string): string {
  const light =
    stats.brightness < 0.18 ? 'The view is dark.' : stats.brightness > 0.72 ? 'The view is bright.' : 'The light is moderate.';
  const motion = stats.motion > 0.12 ? ' I detect movement.' : ' The view is fairly still.';
  const color = stats.warmth > 0.2 ? ' The colors look warm.' : stats.warmth < -0.2 ? ' The colors look cool.' : '';
  if (mode === 'lights') return light;
  if (mode === 'obstacles') {
    return stats.motion > 0.16
      ? 'I detect a lot of change in view, which may mean clutter or movement ahead. This is only a hint.'
      : 'The view looks relatively steady. This is only a hint, not a path you should trust alone.';
  }
  if (mode === 'person' || mode === 'keys' || mode === 'currency') {
    return `${light} I do not have a reliable object detector in this web demo, so I cannot confirm a ${mode === 'person' ? 'person' : mode === 'keys' ? 'key' : 'banknote'}. Use this as a light and motion hint only.`;
  }
  return `${light}${motion}${color}`;
}

export function shouldAnnounce(
  policy: DescriptionPolicy,
  text: string,
  now: number,
): { speak: boolean; policy: DescriptionPolicy } {
  if (!text.trim()) return { speak: false, policy };
  if (text === policy.lastSpoken) return { speak: false, policy };
  if (policy.lastSpoken && now - policy.lastAt < policy.minIntervalMs) return { speak: false, policy };
  return { speak: true, policy: { ...policy, lastSpoken: text, lastAt: now } };
}

export function luminanceFromRgba(data: ArrayLike<number>, bytes = 4): number {
  if (data.length < bytes) return 0;
  let sum = 0;
  let count = 0;
  for (let i = 0; i + 2 < data.length; i += bytes) {
    sum += 0.2126 * (data[i] / 255) + 0.7152 * (data[i + 1] / 255) + 0.0722 * (data[i + 2] / 255);
    count += 1;
  }
  return count ? sum / count : 0;
}

export function motionFromRgba(current: ArrayLike<number>, previous: ArrayLike<number> | null, bytes = 4): number {
  if (!previous || previous.length !== current.length) return 0;
  let sum = 0;
  let count = 0;
  for (let i = 0; i + 2 < current.length; i += bytes) {
    const d =
      Math.abs(current[i] - previous[i]) +
      Math.abs(current[i + 1] - previous[i + 1]) +
      Math.abs(current[i + 2] - previous[i + 2]);
    sum += d / (255 * 3);
    count += 1;
  }
  return count ? sum / count : 0;
}

export function warmthFromRgba(data: ArrayLike<number>, bytes = 4): number {
  if (data.length < bytes) return 0;
  let sum = 0;
  let count = 0;
  for (let i = 0; i + 2 < data.length; i += bytes) {
    sum += (data[i] - data[i + 2]) / 255;
    count += 1;
  }
  return count ? sum / count : 0;
}
