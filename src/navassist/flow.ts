/**
 * Walking directions with injectable geocoder and router.
 * Live defaults: OSM Nominatim + public OSRM, no secret keys.
 * Public demo servers have rate limits and can be down.
 */
export type LatLng = { lat: number; lng: number };

export type GeocodeResult = { ok: true; label: string; location: LatLng } | { ok: false; reason: 'not-found' | 'offline' | 'error' };

export type RouteStep = { instruction: string; distanceM: number; location: LatLng };

export type RouteResult =
  | { ok: true; distanceM: number; durationS: number; steps: RouteStep[] }
  | { ok: false; reason: 'error' | 'offline' };

export type FixResult =
  | { ok: true; location: LatLng; accuracyM?: number }
  | { ok: false; reason: 'denied' | 'unavailable' };

export type Geocoder = (query: string) => Promise<GeocodeResult>;
export type Router = (from: LatLng, to: LatLng) => Promise<RouteResult>;
export type Locator = () => Promise<FixResult>;

export function bearingDegrees(from: LatLng, to: LatLng): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const toDeg = (r: number) => (r * 180) / Math.PI;
  const φ1 = toRad(from.lat);
  const φ2 = toRad(to.lat);
  const Δλ = toRad(to.lng - from.lng);
  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

export function compassLabel(bearing: number): string {
  const dirs = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
  const index = Math.round(bearing / 45) % 8;
  return dirs[index];
}

export function distanceMeters(a: LatLng, b: LatLng): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dφ = toRad(b.lat - a.lat);
  const dλ = toRad(b.lng - a.lng);
  const s =
    Math.sin(dφ / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dλ / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
}

export function formatDistance(meters: number): string {
  if (meters < 15) return 'a few meters';
  if (meters < 1000) return `${Math.round(meters / 5) * 5} meters`;
  const km = meters / 1000;
  return `${km >= 10 ? Math.round(km) : Math.round(km * 10) / 10} kilometers`;
}

export function announceStep(step: RouteStep, from: LatLng): string {
  const dist = formatDistance(step.distanceM);
  const bearing = compassLabel(bearingDegrees(from, step.location));
  return `In ${dist}, ${step.instruction}. That is roughly ${bearing}.`;
}

export function announceFix(location: LatLng, next: RouteStep | undefined): string {
  if (!next) return 'You are near the end of this walking route.';
  const remaining = distanceMeters(location, next.location);
  return `Next: ${next.instruction}, in ${formatDistance(remaining)}. Bearing ${compassLabel(bearingDegrees(location, next.location))}.`;
}

export async function planWalk(
  query: string,
  from: LatLng,
  geocode: Geocoder,
  route: Router,
): Promise<{ speech: string; route?: RouteResult & { ok: true }; place?: string }> {
  const place = await geocode(query);
  if (!place.ok) {
    if (place.reason === 'offline') return { speech: 'You appear to be offline. I cannot fetch live directions.' };
    return { speech: 'I could not find that place. Try a simpler address, or set it again.' };
  }
  const path = await route(from, place.location);
  if (!path.ok) {
    if (path.reason === 'offline') return { speech: 'You appear to be offline. I cannot fetch live directions.' };
    return { speech: 'I could not get walking directions right now. The public map service may be busy or unavailable.' };
  }
  const first = path.steps[0];
  const intro = `I found ${place.label}. The walk is about ${formatDistance(path.distanceM)}.`;
  const next = first ? ` ${announceStep(first, from)}` : '';
  return { speech: intro + next, route: path, place: place.label };
}

/** Public Nominatim lookup. Callers must send a real User-Agent. */
export const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';
/** Public OSRM walking router. */
export const OSRM_WALK_URL = 'https://router.project-osrm.org/route/v1/foot';
