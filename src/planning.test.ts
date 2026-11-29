import { describe, expect, test } from 'bun:test';

import { resolveExpoRuntimePlan } from './planning';

describe('planning entrypoint', () => {
  test('exports resolveExpoRuntimePlan', () => {
    expect(typeof resolveExpoRuntimePlan).toBe('function');
  });

  test('plans the published Permissions owner version with Expo manifest exports', () => {
    const plan = resolveExpoRuntimePlan({
      screens: {
        camera: {
          requires: {
            permissions: { camera: true },
          },
        },
      },
    });
    expect(plan.dependencies).toContainEqual({
      name: '@ankhorage/permissions',
      version: '^0.2.64',
      reasons: ['permission:camera'],
    });
  });
});
