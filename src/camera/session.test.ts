import { describe, expect, it } from 'vitest';

import { classifyCameraError, closeCameraSession, startCameraSession, stopTracks } from './session';

describe('camera session', () => {
  it('starts a session and stops every track on close', async () => {
    const stopped: string[] = [];
    const stream = {
      getTracks: () => [
        { stop: () => stopped.push('a'), readyState: 'live' },
        { stop: () => stopped.push('b'), readyState: 'live' },
      ],
    };
    const started = await startCameraSession(
      { start: async () => ({ ok: true, stream }) },
      'describe',
      1000,
    );
    expect(started.session.active).toBe(true);
    expect(started.session.mode).toBe('describe');
    const closed = closeCameraSession(started.session);
    expect(closed.stopped).toBe(2);
    expect(stopped).toEqual(['a', 'b']);
    expect(closed.session.active).toBe(false);
    expect(closed.session.stream).toBeNull();
  });

  it('returns spoken errors for denied, missing, and in-use cameras', async () => {
    const denied = await startCameraSession({ start: async () => ({ ok: false, error: 'cameraDenied' }) }, 'lights', 1);
    expect(denied.error).toBe('cameraDenied');
    expect(denied.speech).toMatch(/permission is denied/i);
    const none = await startCameraSession(
      { start: async () => ({ ok: true, stream: { getTracks: () => [] } }), enumerate: async () => false },
      'describe',
      1,
    );
    expect(none.error).toBe('cameraUnavailable');
    expect(classifyCameraError({ name: 'NotAllowedError', message: 'denied' })).toBe('cameraDenied');
    expect(classifyCameraError({ name: 'OverconstrainedError', message: 'overconstrained' })).toBe('cameraInUse');
    expect(classifyCameraError({ name: 'NotFoundError', message: 'no device' })).toBe('cameraUnavailable');
  });

  it('stopTracks is safe on a null stream', () => {
    expect(stopTracks(null)).toBe(0);
  });
});
