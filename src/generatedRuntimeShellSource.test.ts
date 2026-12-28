import { expect, test } from 'bun:test';
import { runInNewContext } from 'node:vm';

import type { AppManifest } from '@ankhorage/contracts';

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
  screens: {},
};

test('emits explicit local transport configuration while keeping external requests unavailable without Auth', () => {
  const source = createGeneratedRuntimeShellSource(MANIFEST, [], [], 'local');

  expect(source).toContain(
    "import { createAuthenticatedInternalRuntimeOperationTransport, createLocalRuntimeOperationTransport } from '@ankhorage/expo-runtime/local-operation-transport';",
  );
  expect(source).not.toContain('@ankhorage/expo-runtime/upload-asset');
  expect(source).not.toContain('type RuntimeCapabilityExecutor');
  expect(source).toContain('EXPO_PUBLIC_ANKH_LOCAL_RUNTIME_BEARER_TOKEN');
  expect(source).toContain('EXPO_PUBLIC_ANKH_LOCAL_RUNTIME_HOST_URL');
  expect(source).toContain('process.env.EXPO_PUBLIC_ANKH_LOCAL_RUNTIME_HOST_URL');
  expect(source).toContain("origin === 'internal'");
  expect(source).toContain('createGeneratedRuntimeOperationTransport(undefined, true)');
});

test('narrows statically substituted local transport values before passing them to the fail-closed transport', () => {
  const source = createGeneratedRuntimeShellSource(MANIFEST, [], [], 'local');
  const declaration = source.slice(
    source.indexOf('const manifest = runtimeManifest;'),
    source.indexOf('/** Fail closed when a generated application'),
  );

  for (const [bearerToken, host, expectedToken, expectedHost] of [
    ['secret', 'http://127.0.0.1:3333', 'secret', 'http://127.0.0.1:3333'],
    [42, { url: 'http://127.0.0.1:3333' }, undefined, undefined],
    [undefined, undefined, undefined, undefined],
  ] as const) {
    const options: unknown = runInNewContext(
      `${new Bun.Transpiler({ loader: 'ts' }).transformSync(declaration)}\nlocalRuntimeOperationTransport`,
      {
        createLocalRuntimeOperationTransport: (value: unknown) => value,
        process: {
          env: {
            EXPO_PUBLIC_ANKH_LOCAL_RUNTIME_BEARER_TOKEN: bearerToken,
            EXPO_PUBLIC_ANKH_LOCAL_RUNTIME_HOST_URL: host,
          },
        },
        runtimeManifest: MANIFEST,
      },
    );
    expect(JSON.stringify(options)).toBe(
      JSON.stringify({
        apis: MANIFEST.infra?.apis ?? {},
        bearerToken: expectedToken,
        host: expectedHost,
      }),
    );
  }
});

test('narrows and trims static Map web settings without changing native marker props', () => {
  const source = createGeneratedRuntimeShellSource(MANIFEST, [], []);
  const resolver = source.slice(
    source.indexOf('function resolveGeneratedRuntimeNodeProps('),
    source.indexOf('/** Render the generated Runtime providers'),
  );

  for (const [style, worker, expectedWeb] of [
    [
      ' https://example.test/style ',
      ' https://example.test/worker ',
      { styleUrl: 'https://example.test/style', workerUrl: 'https://example.test/worker' },
    ],
    [42, 'https://example.test/worker', undefined],
    [' ', 'https://example.test/worker', undefined],
    ['https://example.test/style', undefined, undefined],
  ] as const) {
    const props: unknown = runInNewContext(
      `${new Bun.Transpiler({ loader: 'ts' }).transformSync(resolver)}\nresolveGeneratedRuntimeNodeProps({ marker: 'image' }, { node: { type: 'Map' }, props: { id: 'map' } })`,
      {
        process: {
          env: {
            EXPO_PUBLIC_ANKH_MAP_WEB_STYLE_URL: style,
            EXPO_PUBLIC_ANKH_MAP_WEB_WORKER_URL: worker,
          },
        },
      },
    );
    expect(JSON.stringify(props)).toBe(
      JSON.stringify({
        id: 'map',
        native: { markerImages: { marker: 'image' } },
        ...(expectedWeb === undefined ? {} : { web: expectedWeb }),
      }),
    );
  }
});

test('routes declared internal APIs through the authenticated transport outside the local target', () => {
  const source = createGeneratedRuntimeShellSource(
    {
      ...MANIFEST,
      infra: {
        ...MANIFEST.infra,
        environments: { production: { auth: { provider: 'neon' } } },
      },
    },
    [],
    [],
    'production',
  );

  expect(source).toContain(
    `createGeneratedRuntimeOperationTransport(
          createAuthenticatedRuntimeOperationTransport(runtimeAuthPort),
          false,
        ),`,
  );
  expect(source).toContain(
    "localInternalTransportEnabled && manifest.infra.apis?.[input.apiId]?.origin === 'internal'",
  );
});

test('keeps the Acquisition shell without barcode overrides at canonical import owners', () => {
  const source = createGeneratedRuntimeShellSource(
    {
      ...MANIFEST,
      metadata: { ...MANIFEST.metadata, name: 'Acquisition', slug: 'acquisition' },
    },
    [],
    [],
  );

  expect(source).toContain("} from '@ankhorage/expo-runtime/capability-bridge';");
  expect(source).toContain("} from '@ankhorage/runtime';");
  expect(source).not.toContain('createComponentRegistry');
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
  expect(source).toContain('const serializedInput = await serializeUploadAssetInputAsync(input);');
  expect(source).toContain('body: JSON.stringify({ input: serializedInput })');
  expect(source).toContain('const data = await readAuthenticatedMediaResponseAsync(response);');
});

test('keeps authenticated shell declarations independent from the canonical component registry', () => {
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

  expect(source).toContain(
    "import { runtimeComponentRegistry } from './runtimeComponentRegistry';",
  );
  expect(source).not.toContain('const runtimeComponentRegistry = runtimeComponentRegistry;');
  expect(source).not.toContain('createZoraComponentRegistry');
  expect(source).toContain('function resolveAuthenticatedRuntimeOperationHost()');
  expect(source).not.toContain(
    'ApplicationRuntimeHost as resolveAuthenticatedRuntimeOperationHost',
  );
});

test('uses the Neon same-origin host when the public host value is absent or blank', () => {
  const source = createGeneratedRuntimeShellSource(
    {
      ...MANIFEST,
      infra: {
        ...MANIFEST.infra,
        environments: { production: { auth: { provider: 'neon' } } },
      },
    },
    [],
    [],
    'production',
  );

  expect(source).toContain(
    'const configuredHost = process.env.EXPO_PUBLIC_ANKH_RUNTIME_HOST_URL?.trim();',
  );
  expect(source).toContain("configuredHost === undefined || configuredHost === ''");
  expect(resolveGeneratedNeonHost(source, undefined)).toBe('https://acquisition.example');
  expect(resolveGeneratedNeonHost(source, '')).toBe('https://acquisition.example');
  expect(resolveGeneratedNeonHost(source, '  \t')).toBe('https://acquisition.example');
  expect(resolveGeneratedNeonHost(source, ' https://broker.example ')).toBe(
    'https://broker.example',
  );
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

test('applies the route-resolved native status bar through expo-status-bar', () => {
  const source = createGeneratedRuntimeShellSource(MANIFEST, [], []);

  expect(source).toContain("import { StatusBar } from 'expo-status-bar';");
  expect(source).toContain('resolveExpoRuntimeStatusBar(manifest, {');
  expect(source).toContain('<StatusBar hidden={hidden} style={style} />');
  expect(source).toContain('route: routeContext.route,');
  expect(source).toContain('const systemColorScheme = useColorScheme();');
});

function resolveGeneratedNeonHost(source: string, host: string | undefined): unknown {
  const transportSource = source.slice(
    source.lastIndexOf('function resolveAuthenticatedRuntimeOperationHost'),
  );
  const hostDeclaration = transportSource.indexOf(
    'function resolveAuthenticatedRuntimeOperationHost',
  );
  if (hostDeclaration === -1) throw new Error('Generated Neon host expression was not found.');

  const expressionEnd = transportSource.indexOf('\n}', hostDeclaration);
  const expression = transportSource.slice(hostDeclaration, expressionEnd + 2);
  if (expressionEnd === -1) throw new Error('Generated Neon host expression was not found.');

  return runInNewContext(`${expression}\nresolveAuthenticatedRuntimeOperationHost()`, {
    process: { env: { EXPO_PUBLIC_ANKH_RUNTIME_HOST_URL: host } },
    window: { location: { origin: 'https://acquisition.example' } },
  });
}

test('passes the published ZORA component metadata directly to the Runtime renderer configuration', () => {
  const source = createGeneratedRuntimeShellSource(MANIFEST, [], []);

  expect(source).toContain("import { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';");
  expect(source).toContain('componentMeta: ZORA_COMPONENT_META,');
  expect(source).not.toContain('createExpoRuntimeComponentMeta');
});

test('emits only referenced optional imports in canonical group and specifier order', () => {
  const withAuth = createGeneratedRuntimeShellSource(
    {
      ...MANIFEST,
      infra: {
        ...MANIFEST.infra,
        environments: {
          local: {
            auth: { provider: 'neon' },
            deployment: { compute: { provider: 'local' }, runtime: { provider: 'minikube' } },
          },
        },
      },
    },
    [],
    ['ExpoBarcodeScannerAdapter'],
    'local',
  );

  expect(withAuth).toContain("} from '@ankhorage/expo-runtime/upload-asset';");
  expect(withAuth).toContain('  type RuntimeCapabilityExecutor,');
  expect(withAuth).toContain("import { runtimeAuthPort } from './runtimeAuth';");
  expect(withAuth.indexOf('  composeRuntimeCapabilityExecutor,')).toBeLessThan(
    withAuth.indexOf('  createComponentRegistry,'),
  );
  expect(withAuth.indexOf("from 'react-native';")).toBeLessThan(
    withAuth.indexOf("from '@ankhorage/expo-runtime/barcode-scanner';"),
  );
  expect(withAuth.indexOf("import runtimeManifest from '../ankh.manifest';")).toBeLessThan(
    withAuth.indexOf("import { runtimeAuthPort } from './runtimeAuth';"),
  );
  expect(withAuth).toContain('route: routeContext.route,');
});
