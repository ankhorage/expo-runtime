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
    const permissions = plan.dependencies.find(({ name }) => name === '@ankhorage/permissions');
    expect(permissions?.version).toMatch(/^\^0\.4\.\d+$/u);
    expect(permissions?.reasons).toEqual(['permission:camera']);
  });
});
