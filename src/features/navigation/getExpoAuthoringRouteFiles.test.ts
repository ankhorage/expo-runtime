import { describe, expect, test } from 'bun:test';

import type { ExpoAuthoringRouteConfiguration } from '../../types/expoAuthoringRouteDelivery';

import { getExpoAuthoringRouteFiles } from './getExpoAuthoringRouteFiles';

const configuration = {
  dataBindings: {},
  manifestMutationCapabilities: [],
  ownerGaps: [{ routeIds: ['media'], summary: 'Media remains unavailable.' }],
  routes: [
    { availability: 'manifest-ready', id: 'screen-detail', pathname: '/ankh/screens/:screenId' },
    { availability: 'manifest-ready', id: 'theme', pathname: '/ankh/theme' },
    {
      availability: 'unavailable',
      id: 'media',
      pathname: '/ankh/media',
      reason: 'No authorized media capability.',
    },
  ],
  screens: {
    'screen-detail': { id: 'ankh-screen-detail', type: 'Screen' },
    theme: { id: 'ankh-theme', type: 'Screen' },
  },
} satisfies ExpoAuthoringRouteConfiguration;

const runtime = {
  componentRegistryExportName: 'runtimeComponentRegistry',
  componentRegistryModuleSpecifier: '@/generated/runtimeComponentRegistry',
  manifestModuleSpecifier: '@/ankh.manifest',
} as const;

describe('getExpoAuthoringRouteFiles', () => {
  test('maps only manifest-ready canonical screens to normal Runtime Renderer Expo Router files', () => {
    const files = getExpoAuthoringRouteFiles(configuration, runtime);

    expect(files.map(({ relativePath }) => relativePath)).toEqual([
      'ankh/screens/[screenId].tsx',
      'ankh/theme.tsx',
    ]);
    expect(files[0]?.source).toContain("import { RuntimeScreen } from '@ankhorage/runtime';");
    expect(files[0]?.source).toContain(
      'import { runtimeComponentRegistry } from "@/generated/runtimeComponentRegistry";',
    );
    expect(files[0]?.source).toContain('"id": "ankh-screen-detail"');
    expect(files[0]?.source).not.toContain('studio-authoring');
  });

  test('keeps host Runtime composition explicit and rejects unsafe module bindings', () => {
    expect(() =>
      getExpoAuthoringRouteFiles(configuration, {
        ...runtime,
        componentRegistryExportName: 'registry; throw new Error()',
      }),
    ).toThrow('safe explicit Runtime composition modules');
  });

  test('fails closed when a host labels a route manifest-ready without its canonical UiNode', () => {
    const incompleteConfiguration = {
      ...configuration,
      routes: [{ availability: 'manifest-ready', id: 'screens', pathname: '/ankh/screens' }],
    } satisfies ExpoAuthoringRouteConfiguration;

    expect(() => getExpoAuthoringRouteFiles(incompleteConfiguration, runtime)).toThrow(
      "Authoring route 'screens' is manifest-ready without a canonical screen.",
    );
  });

  test('rejects unsafe route segments and remains deterministic for identical inputs', () => {
    const invalidConfiguration = {
      ...configuration,
      routes: [{ availability: 'manifest-ready', id: 'theme', pathname: '/ankh/../theme' }],
    } satisfies ExpoAuthoringRouteConfiguration;

    expect(() => getExpoAuthoringRouteFiles(invalidConfiguration, runtime)).toThrow(
      'unsafe path segment',
    );
    expect(getExpoAuthoringRouteFiles(configuration, runtime)).toEqual(
      getExpoAuthoringRouteFiles(configuration, runtime),
    );
  });
});
