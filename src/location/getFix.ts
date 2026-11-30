import type { LocationFix } from './scheduler';

/**
 * Foreground location lookup. Background updates need extra OS permission
 * and an Android foreground service; this helper is foreground-only.
 */
export async function getCurrentFix(): Promise<
  { ok: true; fix: LocationFix } | { ok: false; reason: string }
> {
  try {
    const Location = await import('expo-location');
    const permission = await Location.requestForegroundPermissionsAsync();
    if (!permission.granted) {
      return {
        ok: false,
        reason:
          'Location permission was not granted. I can only tell you where you are after you allow location access while you use the app.',
      };
    }
    const position = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    let address = `${position.coords.latitude.toFixed(5)}, ${position.coords.longitude.toFixed(5)}`;
    try {
      const places = await Location.reverseGeocodeAsync({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      });
      const place = places[0];
      if (place) {
        address = [place.name, place.street, place.city, place.region]
          .filter(Boolean)
          .join(', ');
      }
    } catch {
      // Coordinates are a valid fallback when geocoding is offline.
    }
    return {
      ok: true,
      fix: {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        address: address || 'an unknown place',
        at: Date.now(),
      },
    };
  } catch {
    return {
      ok: false,
      reason: 'I could not read your location right now.',
    };
  }
}
