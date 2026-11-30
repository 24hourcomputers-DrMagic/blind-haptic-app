/**
 * Pluggable image describers.
 *
 * OnlineVisionDescriber posts the photo to a caller-configured endpoint.
 * No API keys or hosts are bundled. The parent dashboard can store an
 * endpoint locally. If an online call would happen, the description
 * state machine warns that the photo will leave the device.
 *
 * Offline fallback does not run a bundled vision model (none is included).
 * It returns an unavailable result so the app can ask the user to describe
 * the photo by voice. On-device OCR (Apple Vision, ML Kit) would need a
 * future native module and a development build.
 */

export type DescribeResult =
  | { ok: true; text: string; leftDevice: boolean; mode: 'online' | 'offline' }
  | { ok: false; reason: string; leftDevice: boolean };

export type ImageDescriber = {
  id: string;
  mode: 'online' | 'offline';
  describe: (uri: string) => Promise<DescribeResult>;
};

export function createOfflineDescriber(): ImageDescriber {
  return {
    id: 'offline-unavailable',
    mode: 'offline',
    describe: async () => ({
      ok: false,
      leftDevice: false,
      reason:
        'No on-device photo describer is installed. Description unavailable. Please describe this photo by voice.',
    }),
  };
}

export type VisionConfig = {
  endpoint: string;
  /** API key is read at runtime from local settings, never from source. */
  getApiKey: () => Promise<string | null>;
};

export function createOnlineDescriber(config: VisionConfig): ImageDescriber {
  return {
    id: 'online-vision',
    mode: 'online',
    describe: async (uri: string) => {
      const endpoint = config.endpoint.trim();
      if (!endpoint) {
        return {
          ok: false,
          leftDevice: false,
          reason: 'No vision endpoint is configured. You can describe the photo by voice instead.',
        };
      }
      const key = await config.getApiKey();
      // The actual fetch happens only after the privacy warning + yes.
      // A missing key must not invent a default host.
      if (!key) {
        return {
          ok: false,
          leftDevice: false,
          reason: 'No vision API key is stored on this device. Describe the photo by voice, or add a key in parent settings.',
        };
      }
      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${key}`,
          },
          body: JSON.stringify({ imageUri: uri }),
        });
        if (!response.ok) {
          return {
            ok: false,
            leftDevice: true,
            reason: 'The description service returned an error. Please describe the photo by voice.',
          };
        }
        const body = (await response.json()) as { description?: string };
        const text = (body.description ?? '').trim();
        if (!text) {
          return {
            ok: false,
            leftDevice: true,
            reason: 'The description service did not return a description. Please describe the photo by voice.',
          };
        }
        return { ok: true, text, leftDevice: true, mode: 'online' };
      } catch {
        return {
          ok: false,
          leftDevice: true,
          reason: 'The description service could not be reached. Please describe the photo by voice.',
        };
      }
    },
  };
}
