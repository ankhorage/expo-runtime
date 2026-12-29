import { expect, test } from 'bun:test';

import type { AppManifest } from '@ankhorage/contracts';

import packageJson from '../package.json';

import { GENERATED_RUNTIME_DEPENDENCY_VERSIONS } from './expoRuntimePlanningMetadata';
import { resolveExpoRuntimeGeneratedAppScaffold } from './generatedAppScaffold';
import { resolveExpoRuntimeGeneratedAppSources } from './generatedAppSources';

test('emits deterministic Runtime source and Navigator bindings for every referenced manifest screen', () => {
  const manifest = createManifest();

  const first = resolveExpoRuntimeGeneratedAppSources(manifest, undefined, {
    manifestModuleSpecifier: '../ankh.config.json',
    screenModuleSpecifier: '@/generated/runtimeManifestScreens',
  });
  const second = resolveExpoRuntimeGeneratedAppSources(manifest, undefined, {
    manifestModuleSpecifier: '../ankh.config.json',
    screenModuleSpecifier: '@/generated/runtimeManifestScreens',
  });

  expect(first).toEqual(second);
  expect(first.diagnostics).toEqual([]);
  expect(first.dependencies['@ankhorage/surface']).toBeUndefined();
  expect(first.navigatorBindings).toEqual({
    brandingMediaResolver: {
      exportName: 'resolveNavigatorBrandingMedia',
      module: '@/generated/runtimeNavigatorAppearance',
    },
    guards: {},
    screens: {
      detail: {
        exportName: 'ManifestScreen0',
        module: '@/generated/runtimeManifestScreens',
      },
      home: {
        exportName: 'ManifestScreen1',
        module: '@/generated/runtimeManifestScreens',
      },
    },
    themeRoleResolver: {
      exportName: 'resolveNavigatorThemeRole',
      module: '@/generated/runtimeNavigatorAppearance',
    },
  });
  expectGeneratedSources(first);
});

test('binds nested Navigator guards to the generated session check', () => {
  const manifest = createManifest();
  Object.assign(manifest.navigator.routes[0] ?? {}, { guards: ['signed-in'] });
  const result = resolveExpoRuntimeGeneratedAppSources(manifest, undefined, {
    manifestModuleSpecifier: '../ankh.config.json',
    screenModuleSpecifier: '@/generated/runtimeManifestScreens',
  });
  expect(result.navigatorBindings.guards['signed-in']).toEqual({
    module: '@/generated/runtimeNavigatorGuards',
    exportName: 'isAuthenticatedRoute',
  });
});

test('adds published Legend and Store dependencies only for selected persisted state', () => {
  const manifest = createManifest();
  manifest.state = {
    persistence: { paths: ['workspace.currentProject'] },
    provider: 'legend',
  };
  manifest.localStores = {
    consumers: { state: { protection: 'ordinary', store: 'app-state' } },
    stores: {
      'app-state': {
        protection: 'ordinary',
        providers: { web: { provider: 'indexed-db' } },
      },
    },
  };

  const persisted = resolveExpoRuntimeGeneratedAppSources(manifest, undefined, {
    manifestModuleSpecifier: '../ankh.config.json',
    screenModuleSpecifier: '@/generated/runtimeManifestScreens',
  });
  const inMemory = resolveExpoRuntimeGeneratedAppSources(createManifest(), undefined, {
    manifestModuleSpecifier: '../ankh.config.json',
    screenModuleSpecifier: '@/generated/runtimeManifestScreens',
  });

  expect(persisted.dependencies['@ankhorage/state-legend']).toBe('^0.2.2');
  expect(persisted.dependencies['@ankhorage/store']).toBe('^0.2.0');
  expect(inMemory.dependencies['@ankhorage/state-legend']).toBeUndefined();
  expect(inMemory.dependencies['@ankhorage/store']).toBeUndefined();
});

test('keeps generated Ankhorage floors on the compatibility lines of the package contracts', () => {
  const { dependencies } = resolveExpoRuntimeGeneratedAppSources(createManifest(), undefined, {
    manifestModuleSpecifier: '../ankh.config.json',
    screenModuleSpecifier: '@/generated/runtimeManifestScreens',
  });
  const floors = new Map(Object.entries(dependencies));
  const contracts = new Map(
    Object.entries({ ...packageJson.peerDependencies, ...packageJson.dependencies }),
  );

  for (const name of [
    '@ankhorage/contracts',
    '@ankhorage/permissions',
    '@ankhorage/runtime',
    '@ankhorage/zora',
  ]) {
    const floor = floors.get(name) ?? '';
    expect(floor).toMatch(/^\^\d+\.\d+\.\d+$/u);
    expect(Bun.semver.satisfies(floor.slice(1), contracts.get(name) ?? '')).toBe(true);
  }

  expect(GENERATED_RUNTIME_DEPENDENCY_VERSIONS['@ankhorage/permissions']).toBe(
    floors.get('@ankhorage/permissions'),
  );
});

function expectGeneratedSources(
  result: ReturnType<typeof resolveExpoRuntimeGeneratedAppSources>,
): void {
  expect(result.files).toEqual([
    expect.objectContaining({ relativePath: 'src/generated/runtimeComponentRegistry.tsx' }),
    expect.objectContaining({ relativePath: 'src/generated/runtimeManifestScreens.tsx' }),
    expect.objectContaining({ relativePath: 'src/generated/runtimeBundledMedia.ts' }),
    expect.objectContaining({ relativePath: 'src/generated/runtimeNavigatorAppearance.ts' }),
  ]);
  expect(result.files[0]?.source).toContain("import { Screen } from '@ankhorage/zora/layout';");
  expect(result.files[0]?.source).toContain(`createZoraComponentRegistry({
  Screen,
})`);
  expect(result.files[1]?.source).toContain("import { RuntimeScreen } from '@ankhorage/runtime';");
  expect(result.files[1]?.source).toContain(
    "import { runtimeComponentRegistry } from './runtimeComponentRegistry';",
  );
  expect(result.files[1]?.source).not.toContain('createZoraComponentRegistry');
  expect(result.files[1]?.source).toContain("createManifestScreen('detail')");
  expect(result.files[1]?.source).toContain("createManifestScreen('home')");
  expect(result.files[2]?.source).toContain('export const bundledMediaRegistry');
  expect(result.files[1]?.source).toContain(
    "\n\nimport runtimeManifest from '../ankh.config.json';",
  );
  expect(result.files[3]?.source).toContain(
    "\n\nimport runtimeManifest from '../ankh.config.json';\n\nimport { bundledMediaRegistry } from './runtimeBundledMedia';",
  );
  expect(result.files[3]?.source).not.toContain('navigationThemeRoles[themeRole]');
  expect(result.files[3]?.source).not.toContain('assets[mediaId]');
  expect(result.files[3]?.source).toContain("from '@ankhorage/zora/theme'");
  expect(result.files[3]?.source).toContain(
    "'navigation.background': activeTheme.semantics.brand.strong",
  );
}

test('imports nested repeat fallback Map references through the published component entrypoint', () => {
  const manifest = createManifest();
  manifest.screens.home.root.children = [
    {
      id: 'map-fallback-host',
      type: 'View',
      repeat: {
        empty: [{ id: 'map', type: 'Map' }],
        source: { kind: 'state', path: 'markers' },
      },
    },
  ];

  const result = resolveExpoRuntimeGeneratedAppSources(manifest, undefined, {
    manifestModuleSpecifier: '../ankh.config.json',
    screenModuleSpecifier: '@/generated/runtimeManifestScreens',
  });

  expect(result.files[0]?.source).toContain("import { Map } from '@ankhorage/zora/map';");
  expect(result.files[0]?.source).toContain(`createZoraComponentRegistry({
  Screen,
  Map,
  View,
})`);
});

test('emits one canonical component registry for the shell and manifest screens', () => {
  const manifest = createManifest();
  const componentRegistryEntries = [
    {
      exportName: 'EmbeddedTargetRuntime',
      moduleSpecifier:
        '@/features/embedded-target-application/adapters/inbound/EmbeddedTargetRuntime',
      type: 'EmbeddedTargetApplication',
    },
  ] as const;
  const generatedSources = resolveExpoRuntimeGeneratedAppSources(manifest, undefined, {
    componentRegistryEntries,
    manifestModuleSpecifier: '../ankh.config.json',
    screenModuleSpecifier: '@/generated/runtimeManifestScreens',
  });
  const registrySource = generatedSources.files[0]?.source;
  const screenSource = generatedSources.files[1]?.source;
  const shellSource = resolveExpoRuntimeGeneratedAppScaffold(manifest, undefined).files.at(
    -1,
  )?.source;

  const applicationImport =
    "import { EmbeddedTargetRuntime as GeneratedApplicationComponent0 } from '@/features/embedded-target-application/adapters/inbound/EmbeddedTargetRuntime';";
  const selectedRegistry = `createZoraComponentRegistry({
  Screen,
  'EmbeddedTargetApplication': GeneratedApplicationComponent0,
})`;
  expect(registrySource).toContain(applicationImport);
  expect(registrySource).toContain(selectedRegistry);
  expect(screenSource).toContain(
    "import { runtimeComponentRegistry } from './runtimeComponentRegistry';",
  );
  expect(shellSource).toContain(
    "import { runtimeComponentRegistry } from './runtimeComponentRegistry';",
  );
  expect(screenSource).not.toContain(applicationImport);
  expect(shellSource).not.toContain(applicationImport);
  expect(screenSource).not.toContain('createZoraComponentRegistry');
  expect(shellSource).not.toContain('createZoraComponentRegistry');
  expect(registrySource?.match(/createZoraComponentRegistry/gu)).toHaveLength(2);
  expect(screenSource).not.toContain('import(');
  expect(shellSource).not.toContain('import(');
});

test('refuses an application component binding that collides with a generated manifest screen import', () => {
  expect(() =>
    resolveExpoRuntimeGeneratedAppSources(createManifest(), undefined, {
      componentRegistryEntries: [
        {
          exportName: 'ApplicationRuntimeScreen',
          moduleSpecifier: '@/components/ApplicationRuntimeScreen',
          type: 'RuntimeScreen',
        },
      ],
      manifestModuleSpecifier: '../ankh.config.json',
      screenModuleSpecifier: '@/generated/runtimeManifestScreens',
    }),
  ).toThrow(
    "Generated application component registry entry 'RuntimeScreen' collides with an existing generated module binding.",
  );
});

test('fails closed with deterministic diagnostics when Navigator references no manifest screen', () => {
  const manifest = createManifest({ navigatorScreenId: 'missing' });

  const result = resolveExpoRuntimeGeneratedAppSources(manifest, undefined, {
    manifestModuleSpecifier: '../ankh.config.json',
    screenModuleSpecifier: '@/generated/runtimeManifestScreens',
  });

  expect(result.diagnostics).toEqual([
    {
      code: 'missing-manifest-screen',
      message:
        "Navigator references manifest screen 'missing', but no matching manifest screen exists.",
      screenId: 'missing',
      severity: 'error',
    },
  ]);
  expect(result.files).toEqual([]);
  expect(result.navigatorBindings).toEqual({ guards: {}, screens: {} });
});

test('reports an invalid caller module binding without emitting a fake Runtime screen', () => {
  const result = resolveExpoRuntimeGeneratedAppSources(createManifest(), undefined, {
    manifestModuleSpecifier: '',
    screenModuleSpecifier: '@/generated/runtimeManifestScreens',
  });

  expect(result.diagnostics).toEqual([
    {
      code: 'invalid-manifest-module-specifier',
      message: 'manifestModuleSpecifier must be a non-empty static module specifier.',
      severity: 'error',
    },
  ]);
  expect(result.files).toEqual([]);
});

/*** Create the smallest complete manifest needed to exercise generated Runtime screen ownership. */
function createManifest(options: { readonly navigatorScreenId?: string } = {}): AppManifest {
  const navigatorScreenId = options.navigatorScreenId ?? 'home';
  return {
    activeThemeId: 'default',
    infra: {
      environments: {
        local: {
          deployment: {
            compute: { provider: 'local' },
            runtime: { provider: 'minikube' },
          },
        },
      },
      modules: {},
    },
    metadata: {
      category: 'utilities_tools',
      name: 'Generated app',
      slug: 'generated-app',
      themeId: 'default',
      version: '1.0.0',
    },
    navigator: {
      routes: [
        { name: 'home', screenId: navigatorScreenId },
        {
          name: 'detail',
          navigator: { routes: [{ name: 'detail', screenId: 'detail' }], type: 'stack' },
        },
      ],
      type: 'stack',
    },
    screens: {
      detail: { id: 'detail', name: 'Detail', root: { id: 'detail-root', type: 'Screen' } },
      home: { id: 'home', name: 'Home', root: { id: 'home-root', type: 'Screen' } },
    },
    settings: { localization: { defaultLocale: 'en', locales: ['en'] } },
    themes: {
      default: {
        dark: { harmony: 'analogous', primaryColor: '#000000' },
        id: 'default',
        light: { harmony: 'analogous', primaryColor: '#ffffff' },
        name: 'Default',
      },
    },
  };
}
