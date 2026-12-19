import { expect, test } from 'bun:test';

import { GENERATED_RUNTIME_DEPENDENCY_VERSIONS } from './expoRuntimePlanningMetadata';
import { EXPO_PLATFORM } from './platform';
import { resolveExpoRuntimePlan } from './resolveExpoRuntimePlan';

test('plans biometric metadata without a fabricated PermissionsProvider grant', () => {
  const plan = resolveExpoRuntimePlan({
    screens: { home: { requires: { permissions: { biometrics: true } } } },
  });
  expect(plan.providers).toEqual([]);
  expect(plan.dependencies).toEqual([
    {
      name: EXPO_PLATFORM.packages.localAuthentication.name,
      version: EXPO_PLATFORM.packages.localAuthentication.version,
      reasons: ['permission:biometrics'],
    },
  ]);
});

test('plans native protected-session composition through the existing device-authentication provider', () => {
  const plan = resolveExpoRuntimePlan({
    deviceAuthentication: {
      appLock: { backgroundTimeoutMs: 30_000, launchLock: true },
      protectedSession: true,
    },
    screens: {},
  });
  expect(plan.providers).toEqual(['deviceAuthentication']);
  expect(plan.dependencies).toContainEqual({
    name: '@ankhorage/expo-runtime',
    version: GENERATED_RUNTIME_DEPENDENCY_VERSIONS['@ankhorage/expo-runtime'],
    reasons: ['deviceAuthentication', 'runtime:expo'],
  });
  expect(plan.diagnostics).toEqual([]);
});
