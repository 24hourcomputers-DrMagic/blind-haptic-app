import { describe, expect, it } from 'vitest';

import {
  announceFix,
  bearingDegrees,
  compassLabel,
  distanceMeters,
  formatDistance,
  planWalk,
  type Geocoder,
  type Locator,
  type Router,
} from './flow';

const library = { lat: 48.43, lng: -123.36 };
const hall = { lat: 48.431, lng: -123.365 };

describe('walking navigation', () => {
  const geocode: Geocoder = async (query) => {
    if (query.toLowerCase().includes('zzz-unknown')) return { ok: false, reason: 'not-found' };
    if (query === 'offline') return { ok: false, reason: 'offline' };
    return { ok: true, label: 'The Library, Sooke', location: library };
  };
  const route: Router = async (from, to) => ({
    ok: true,
    distanceM: distanceMeters(from, to),
    durationS: 300,
    steps: [{ instruction: 'turn right onto Main Street', distanceM: 80, location: to }],
  });
  const locate: Locator = async () => ({ ok: true, location: hall });

  it('plans a walk with a mocked geocoder and router, and announces bearing and distance', async () => {
    const fix = await locate();
    if (!fix.ok) throw new Error('expected a fix');
    const plan = await planWalk('the library', fix.location, geocode, route);
    expect(plan.place).toMatch(/Library/i);
    expect(plan.speech).toMatch(/walk is about/i);
    expect(plan.speech).toMatch(/Main Street/);
    expect(plan.speech).toMatch(/meters|few meters/i);
    expect(plan.route?.ok).toBe(true);
    if (!plan.route?.ok) return;
    const update = announceFix(fix.location, plan.route.steps[0]);
    expect(update).toMatch(/Next:/);
    expect(update).toMatch(/Bearing/);
  });

  it('falls back honestly when the place is missing or the device is offline', async () => {
    const missing = await planWalk('zzz-unknown', hall, geocode, route);
    expect(missing.speech).toMatch(/could not find/i);
    const offline = await planWalk('offline', hall, geocode, route);
    expect(offline.speech).toMatch(/offline/i);
  });

  it('computes bearings and distances stably', () => {
    expect(compassLabel(0)).toBe('north');
    expect(compassLabel(90)).toBe('east');
    expect(formatDistance(8)).toBe('a few meters');
    expect(formatDistance(80)).toMatch(/80 meters/);
    expect(bearingDegrees({ lat: 0, lng: 0 }, { lat: 0, lng: 1 })).toBeCloseTo(90, 0);
    expect(distanceMeters(hall, hall)).toBe(0);
  });
});
