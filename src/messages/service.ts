/**
 * Pluggable incoming-message read-aloud service.
 *
 * Android: a local Expo module (modules/notification-reader) can receive
 * notifications through NotificationListenerService after the user grants
 * Notification access and a parent enables consent. This requires a
 * development or production build, not Expo Go.
 *
 * iOS: the module reports unsupported. The app reads the guidance from
 * PlatformFeatures and walks the user through Announce Notifications.
 */

export type IncomingMessage = {
  packageName?: string;
  title: string;
  body: string;
  receivedAt: number;
};

export type MessageReader = {
  isSupported: () => Promise<boolean>;
  hasListenerAccess?: () => Promise<boolean>;
  openListenerSettings?: () => Promise<void>;
  setConsent: (granted: boolean) => Promise<void>;
  getConsent: () => Promise<boolean>;
  subscribe: (handler: (message: IncomingMessage) => void) => () => void;
};

class UnsupportedReader implements MessageReader {
  async isSupported() {
    return false;
  }
  async setConsent() {
    // iOS cannot hold this consent for SMS access because the OS forbids it.
  }
  async getConsent() {
    return false;
  }
  subscribe() {
    return () => undefined;
  }
}

export function createUnsupportedReader(): MessageReader {
  return new UnsupportedReader();
}
