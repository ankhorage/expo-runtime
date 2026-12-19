import { describe, expect, test } from 'bun:test';

import {
  authenticateExpoDeviceAsync,
  type ExpoLocalAuthenticationAdapter,
  shouldLockAfterBackground,
} from './deviceAuthenticationRuntime';

const adapter = (
  overrides: Partial<ExpoLocalAuthenticationAdapter> = {},
): ExpoLocalAuthenticationAdapter => ({
  SecurityLevel: { BIOMETRIC_STRONG: 3, BIOMETRIC_WEAK: 2 },
  authenticateAsync: () => Promise.resolve({ success: true }),
  getEnrolledLevelAsync: () => Promise.resolve(3),
  hasHardwareAsync: () => Promise.resolve(true),
  isEnrolledAsync: () => Promise.resolve(true),
  ...overrides,
});

describe('authenticateExpoDeviceAsync', () => {
  test('requires strong enrolled biometrics by default and preserves device-credential fallback policy', async () => {
    const calls: unknown[] = [];
    const result = await authenticateExpoDeviceAsync(
      adapter({
        authenticateAsync: (options) => {
          calls.push(options);
          return Promise.resolve({ success: true });
        },
      }),
      { deviceCredentialFallback: true },
      'Unlock this app.',
    );

    expect(result).toEqual({ status: 'authenticated' });
    expect(calls).toEqual([
      {
        biometricsSecurityLevel: 'strong',
        disableDeviceFallback: false,
        promptMessage: 'Unlock this app.',
      },
    ]);
  });

  test('allows weak biometrics only when the portable policy explicitly relaxes the requirement', async () => {
    const result = await authenticateExpoDeviceAsync(
      adapter({ getEnrolledLevelAsync: () => Promise.resolve(2) }),
      { biometricSecurityLevel: 'weak' },
      'Confirm this sensitive action.',
    );

    expect(result).toEqual({ status: 'authenticated' });
  });

  test('keeps an insufficient or unavailable device locked by returning an unavailable result', async () => {
    const insufficient = await authenticateExpoDeviceAsync(
      adapter({ getEnrolledLevelAsync: () => Promise.resolve(2) }),
      undefined,
      'Unlock this app.',
    );
    const unenrolled = await authenticateExpoDeviceAsync(
      adapter({ isEnrolledAsync: () => Promise.resolve(false) }),
      undefined,
      'Unlock this app.',
    );
    expect(insufficient).toMatchObject({ status: 'unavailable' });
    expect(unenrolled).toEqual({
      error: 'Device authentication is not enrolled.',
      status: 'unavailable',
    });
  });
});

describe('shouldLockAfterBackground', () => {
  test('locks only after the declared timeout and leaves apps without an app-lock policy unchanged', () => {
    expect(shouldLockAfterBackground({ appLock: { backgroundTimeoutMs: 500 } }, 499)).toBe(false);
    expect(shouldLockAfterBackground({ appLock: { backgroundTimeoutMs: 500 } }, 500)).toBe(true);
    expect(shouldLockAfterBackground(undefined, 1000)).toBe(false);
  });
});
