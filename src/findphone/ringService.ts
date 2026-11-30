/**
 * Companion "ring my phone" path. This is a mock-able interface.
 * There is no live push backend in this repository.
 */
export type RingRequest = {
  deviceId: string;
  requestedBy: 'parent' | 'self';
  at: number;
};

export type RingService = {
  requestRing: (request: RingRequest) => Promise<{ accepted: boolean; reason?: string }>;
  subscribe: (handler: (request: RingRequest) => void) => () => void;
};

export function createMockRingService(): RingService {
  const handlers = new Set<(request: RingRequest) => void>();
  return {
    requestRing: async (request) => {
      for (const handler of handlers) handler(request);
      return { accepted: true };
    },
    subscribe: (handler) => {
      handlers.add(handler);
      return () => {
        handlers.delete(handler);
      };
    },
  };
}

export const OS_FIND_GUIDANCE = {
  ios: 'On iPhone, open the Find My app on another Apple device, or ask someone you trust to open Find My and play a sound on this iPhone. You can also say Hey Siri, find my iPhone.',
  android:
    'On Android, use Google Find Hub (Find My Device) at android.com/find, or ask someone you trust to play a sound on this phone from that site. The device must be on and have a network connection.',
};
