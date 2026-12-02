import type { AppManifest } from '@ankhorage/contracts';
import { expect, test } from 'bun:test';

import { createGeneratedRuntimeShellSource } from './generatedRuntimeShellSource';

const MANIFEST: Pick<AppManifest, 'metadata'> & Partial<Pick<AppManifest, 'infra'>> = {
  infra: {
    apis: {
      studio: {
        basePath: '/',
        endpoints: {
          projects: {
            id: 'projects',
            kind: 'http',
            operations: {
              openProject: {
                id: 'openProject',
                intent: 'read',
                method: 'GET',
                path: '/projects/{id}',
                protocol: 'http',
                request: { parameters: [{ location: 'path', name: 'id' }] },
              },
            },
          },
        },
        id: 'studio',
        origin: 'internal',
        protocol: 'rest',
      },
    },
    environments: {},
    modules: {},
  },
  metadata: {
    category: 'utilities_tools',
    name: 'Generated App',
    slug: 'generated-app',
    themeId: 'default',
    version: '1.2.3',
  },
};

test('emits explicit local transport configuration while keeping external requests unavailable without Auth', () => {
  const source = createGeneratedRuntimeShellSource(MANIFEST, [], []);

  expect(source).toContain(
    "import { createLocalRuntimeOperationTransport } from '@ankhorage/expo-runtime/local-operation-transport';",
  );
  expect(source).toContain('EXPO_PUBLIC_ANKH_LOCAL_RUNTIME_HOST_URL');
  expect(source).toContain('process.env.EXPO_PUBLIC_ANKH_LOCAL_RUNTIME_HOST_URL');
  expect(source).toContain("origin === 'internal'");
  expect(source).toContain('createGeneratedRuntimeOperationTransport(undefined)');
});

test('keeps the authenticated broker transport for external operations when Supabase Auth is configured', () => {
  const source = createGeneratedRuntimeShellSource(
    {
      ...MANIFEST,
      infra: {
        ...MANIFEST.infra,
        environments: { local: { auth: { provider: 'supabase' } } },
      },
    },
    [],
    [],
    'local',
  );

  expect(source).toContain('createAuthenticatedRuntimeOperationTransport(runtimeAuthPort)');
  expect(source).toContain('/api/runtime/external/');
});

test('applies the manifest theme, owns one application state adapter and composes navigation without overriding API execution', () => {
  const source = createGeneratedRuntimeShellSource(MANIFEST, [], []);

  expect(source).toContain('themeConfig={manifest.themes[manifest.activeThemeId]}');
  expect(source).toContain('mode={manifest.activeThemeMode}');
  expect(source).toContain('<ManifestProvider manifest={manifest} stateAdapter={stateAdapter}>');
  expect(source).toContain('useMemo(createRuntimeMemoryStateAdapter, [])');
  expect(source).toContain('fallback: composeRuntimeCapabilityExecutor({ apiCapabilityExecutor })');
  expect(source).toContain("'navigator.route': routeContext");
  expect(source).toContain('createExpoRuntimeRouterAdapter(router)');
  expect(source).not.toContain('router.navigate(target)');
  expect(source.match(/createExpoRuntimeNavigationExecutor\(/gu)).toHaveLength(1);
});
