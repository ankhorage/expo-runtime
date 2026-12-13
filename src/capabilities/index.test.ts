import { describe, expect, test } from 'bun:test';

import { isCapabilityCatalog } from '@ankhorage/capability';

import packageJson from '../../package.json';

import { CAPABILITIES } from './index';

describe('Expo Runtime capability catalog', () => {
  test('contains unique valid canonical descriptors', () => {
    expect(isCapabilityCatalog(CAPABILITIES)).toBe(true);
    expect(new Set(CAPABILITIES.map(({ id }) => id)).size).toBe(CAPABILITIES.length);
    expect(CAPABILITIES.map(({ id }) => id)).toEqual(['expo.alert']);
  });

  test('matches the published package metadata catalog', () => {
    expect(packageJson.ankh.provider).toBeNull();
    expect(packageJson.ankh.capabilities).toEqual(CAPABILITIES);
  });
});
