import { expect, test } from 'bun:test';

import { authenticateExpoDeviceAsync } from './deviceAuthenticationRuntime';

test('normalizes native prompt failures without resolving an unlock', async () => {
  const result = await authenticateExpoDeviceAsync(
    {
      SecurityLevel: { BIOMETRIC_STRONG: 3, BIOMETRIC_WEAK: 2 },
      authenticateAsync: () => Promise.reject(new Error('native_prompt_failed')),
      getEnrolledLevelAsync: () => Promise.resolve(3),
      hasHardwareAsync: () => Promise.resolve(true),
      isEnrolledAsync: () => Promise.resolve(true),
    },
    undefined,
    'Unlock this app.',
  );

  expect(result).toEqual({ error: 'native_prompt_failed', status: 'failed' });
});
