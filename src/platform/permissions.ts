export type PermissionName = 'camera' | 'location' | 'microphone';
export type PermissionState = 'granted' | 'denied' | 'unavailable' | 'prompt';

export type PermissionAdapter = {
  query: (name: PermissionName) => Promise<PermissionState>;
};

export function permissionSpeech(name: PermissionName, state: PermissionState): string | null {
  if (state === 'granted' || state === 'prompt') return null;
  if (name === 'camera' && state === 'denied') return 'cameraDenied';
  if (name === 'camera') return 'cameraUnavailable';
  if (name === 'location' && state === 'denied') return 'geoDenied';
  if (name === 'location') return 'geoUnavailable';
  if (name === 'microphone' && state === 'denied') return 'micDenied';
  return 'micUnavailable';
}

export async function readPermission(
  adapter: PermissionAdapter,
  name: PermissionName,
): Promise<PermissionState> {
  try {
    return await adapter.query(name);
  } catch {
    return 'unavailable';
  }
}
