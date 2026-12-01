import type { CameraMode } from '../panel/buttons';
import { spokenError, type SpokenErrorId } from '../platform/errors';

export type MediaTrackLike = { stop: () => void; readyState?: string };

export type MediaStreamLike = { getTracks: () => MediaTrackLike[] };

export type CameraStartResult =
  | { ok: true; stream: MediaStreamLike }
  | { ok: false; error: SpokenErrorId };

export type CameraAdapter = {
  start: (constraints?: { facingMode?: string }) => Promise<CameraStartResult>;
  enumerate?: () => Promise<boolean>;
};

export type CameraSession = {
  active: boolean;
  mode: CameraMode | null;
  stream: MediaStreamLike | null;
  openedAt: number;
};

export function idleCamera(): CameraSession {
  return { active: false, mode: null, stream: null, openedAt: 0 };
}

export function stopTracks(stream: MediaStreamLike | null): number {
  if (!stream) return 0;
  const tracks = stream.getTracks();
  for (const track of tracks) {
    try {
      track.stop();
    } catch {
      // ignore
    }
  }
  return tracks.length;
}

export async function startCameraSession(
  adapter: CameraAdapter,
  mode: CameraMode,
  now: number,
): Promise<{ session: CameraSession; error?: SpokenErrorId; speech?: string }> {
  if (adapter.enumerate) {
    try {
      const hasCamera = await adapter.enumerate();
      if (!hasCamera) {
        return { session: idleCamera(), error: 'cameraUnavailable', speech: spokenError('cameraUnavailable') };
      }
    } catch {
      // Fall through and try to start.
    }
  }
  const result = await adapter.start({ facingMode: 'environment' });
  if (!result.ok) {
    return { session: idleCamera(), error: result.error, speech: spokenError(result.error) };
  }
  return { session: { active: true, mode, stream: result.stream, openedAt: now } };
}

export function closeCameraSession(session: CameraSession): { session: CameraSession; stopped: number } {
  const stopped = stopTracks(session.stream);
  return { session: idleCamera(), stopped };
}

export function classifyCameraError(error: unknown): SpokenErrorId {
  const name = error && typeof error === 'object' && 'name' in error ? String((error as { name: string }).name) : '';
  const message = error && typeof error === 'object' && 'message' in error ? String((error as { message: string }).message) : String(error);
  if (name === 'NotAllowedError' || /permission|denied/i.test(message)) return 'cameraDenied';
  if (name === 'NotFoundError' || /not found|no camera|no device/i.test(message)) return 'cameraUnavailable';
  if (name === 'NotReadableError' || name === 'OverconstrainedError' || /in use|overconstrained/i.test(message)) {
    return 'cameraInUse';
  }
  return 'cameraUnavailable';
}
