import { describe, expect, it } from 'vitest';

import { getPlatformFeatures } from './PlatformFeatures';

describe('platform features', () => {
  it('supports notification-listener message read-aloud only on Android', () => {
    const android = getPlatformFeatures('android');
    expect(android.notificationListenerPermission).toBe(true);
    expect(android.incomingMessageReadAloud).toBe('requires-dev-build');

    const ios = getPlatformFeatures('ios');
    expect(ios.incomingMessageReadAloud).toBe('unsupported-use-system');
    expect(ios.incomingMessageGuidance.toLowerCase()).toContain('announce notifications');
    expect(ios.notificationListenerPermission).toBe(false);
  });
});
