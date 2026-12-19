import { expect, test } from 'bun:test';

import { createDeviceAuthenticationCoordinator } from './deviceAuthenticationCoordinator';
import type { ExpoDeviceAuthenticationResult } from './deviceAuthenticationRuntime';

test('keeps a manually re-locked app locked when an earlier unlock finishes late', async () => {
  let resolveAuthentication: ((result: ExpoDeviceAuthenticationResult) => void) | undefined;
  const states: string[] = [];
  const coordinator = createDeviceAuthenticationCoordinator(
    () =>
      new Promise((resolve) => {
        resolveAuthentication = resolve;
      }),
    () => states.push('locked'),
    () => states.push('unlocked'),
  );

  const unlock = coordinator.unlockAsync();
  coordinator.lock();
  resolveAuthentication?.({ status: 'authenticated' });

  expect(await unlock).toEqual({ status: 'authenticated' });
  expect(states).toEqual(['locked']);
});

test('does not treat a sensitive-action prompt as an app unlock request', async () => {
  let resolveAuthentication: ((result: ExpoDeviceAuthenticationResult) => void) | undefined;
  const states: string[] = [];
  const coordinator = createDeviceAuthenticationCoordinator(
    () =>
      new Promise((resolve) => {
        resolveAuthentication = resolve;
      }),
    () => states.push('locked'),
    () => states.push('unlocked'),
  );

  const confirmation = coordinator.confirmSensitiveActionAsync();
  const unlock = coordinator.unlockAsync();
  resolveAuthentication?.({ status: 'authenticated' });

  expect(await confirmation).toEqual({ status: 'authenticated' });
  expect(await unlock).toEqual({
    error: 'authentication_in_progress',
    status: 'cancelled',
  });
  expect(states).toEqual([]);
});

test('shares an in-flight unlock request without starting a second native prompt', async () => {
  let resolveAuthentication: ((result: ExpoDeviceAuthenticationResult) => void) | undefined;
  let promptCount = 0;
  const coordinator = createDeviceAuthenticationCoordinator(
    () => {
      promptCount += 1;
      return new Promise((resolve) => {
        resolveAuthentication = resolve;
      });
    },
    () => undefined,
    () => undefined,
  );

  const first = coordinator.unlockAsync();
  const second = coordinator.unlockAsync();
  resolveAuthentication?.({ status: 'cancelled', error: 'user_cancel' });

  expect(await first).toEqual({ status: 'cancelled', error: 'user_cancel' });
  expect(await second).toEqual({ status: 'cancelled', error: 'user_cancel' });
  expect(promptCount).toBe(1);
});
