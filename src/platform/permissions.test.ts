import { describe, expect, it } from 'vitest';

import { permissionSpeech, readPermission, type PermissionName, type PermissionState } from './permissions';
import { spokenError } from './errors';

describe('permission prompts', () => {
  const names: PermissionName[] = ['camera', 'location', 'microphone'];
  const states: PermissionState[] = ['granted', 'denied', 'unavailable', 'prompt'];

  it('covers granted, denied, and unavailable for camera, location, and mic', async () => {
    for (const name of names) {
      for (const state of states) {
        const adapter = { query: async () => state };
        expect(await readPermission(adapter, name)).toBe(state);
        const speechId = permissionSpeech(name, state);
        if (state === 'granted' || state === 'prompt') {
          expect(speechId).toBeNull();
        } else {
          expect(speechId).toBeTruthy();
          expect(spokenError(speechId as Parameters<typeof spokenError>[0]).length).toBeGreaterThan(10);
        }
      }
    }
  });

  it('treats a throwing query as unavailable', async () => {
    expect(await readPermission({ query: async () => { throw new Error('no api'); } }, 'camera')).toBe('unavailable');
  });
});
