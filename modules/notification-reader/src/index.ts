import { Platform } from 'react-native';

export type IncomingMessageEvent = {
  packageName?: string;
  title: string;
  body: string;
  receivedAt: number;
};

type NativeModuleShape = {
  isSupported: () => boolean;
  hasListenerAccess: () => Promise<boolean>;
  openListenerSettings: () => Promise<void>;
  setConsent: (granted: boolean) => Promise<void>;
  getConsent: () => Promise<boolean>;
  addListener: (event: 'onMessage', handler: (event: IncomingMessageEvent) => void) => { remove: () => void };
};

async function loadNative(): Promise<NativeModuleShape | null> {
  if (Platform.OS !== 'android') {
    return null;
  }
  try {
    const { requireNativeModule } = await import('expo-modules-core');
    return requireNativeModule('NotificationReader') as NativeModuleShape;
  } catch {
    return null;
  }
}

export async function isNotificationReaderSupported(): Promise<boolean> {
  const native = await loadNative();
  return native?.isSupported() ?? false;
}

export async function hasNotificationListenerAccess(): Promise<boolean> {
  const native = await loadNative();
  return native ? native.hasListenerAccess() : false;
}

export async function openNotificationListenerSettings(): Promise<void> {
  const native = await loadNative();
  await native?.openListenerSettings();
}

export async function setNotificationConsent(granted: boolean): Promise<void> {
  const native = await loadNative();
  await native?.setConsent(granted);
}

export async function getNotificationConsent(): Promise<boolean> {
  const native = await loadNative();
  return native ? native.getConsent() : false;
}

export function subscribeToIncomingMessages(
  handler: (event: IncomingMessageEvent) => void,
): () => void {
  let remove: () => void = () => {};
  loadNative().then((native) => {
    if (!native) return;
    const sub = native.addListener('onMessage', handler);
    remove = () => {
      sub.remove();
    };
  });
  return () => {
    remove();
  };
}
