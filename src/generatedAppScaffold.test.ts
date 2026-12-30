import { expect, test } from 'bun:test';

import type { AppManifest } from '@ankhorage/contracts';
import { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';

import { createExpoRuntimeEventCapabilityResolver } from './capabilityBridge';
import { GENERATED_RUNTIME_DEPENDENCY_VERSIONS } from './expoRuntimePlanningMetadata';
import { resolveExpoRuntimeGeneratedAppScaffold } from './generatedAppScaffold';
import { EXPO_PLATFORM } from './platform';
import type { ExpoRuntimePlan } from './resolveExpoRuntimePlan';

const MANIFEST: AppManifest = {
  activeThemeId: 'default',
  infra: {
    environments: {
      local: { deployment: { compute: { provider: 'local' }, runtime: { provider: 'minikube' } } },
    },
    modules: {},
  },
  metadata: {
    category: 'utilities_tools',
    name: 'Generated App',
    slug: 'generated-app',
    themeId: 'default',
    version: '1.2.3',
  },
  navigator: { routes: [], type: 'stack' },
  screens: {},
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

const PLAN: ExpoRuntimePlan = {
  capabilities: [],
  dependencies: [
    { name: 'expo-camera', version: EXPO_PLATFORM.packages.camera.version, reasons: [] },
  ],
  diagnostics: [],
  impliedPermissions: [],
  nativeConfig: {
    androidPermissions: ['android.permission.CAMERA'],
    configHints: [],
    plugins: [{ name: 'expo-camera' }],
  },
  needsPermissionsProvider: true,
  permissions: [],
  providers: ['permissions'],
  runtimeAdapters: [],
  usesExpoRuntimeRegistry: false,
};

test('emits deterministic portable package, Expo config, and Runtime shell sources', () => {
  const result = resolveExpoRuntimeGeneratedAppScaffold(MANIFEST, PLAN);
  const shell = result.files.at(-1)?.source ?? '';

  expect(result).toEqual(resolveExpoRuntimeGeneratedAppScaffold(MANIFEST, PLAN));
  expectGeneratedFilePaths(result.files);
  expectGeneratedPackageSource(result.files[0]?.source ?? '');
  expectGeneratedExpoConfigSource(result.files[1]?.source ?? '');
  expectGeneratedExpoConfigPackageConsistency(
    result.files[0]?.source ?? '',
    result.files[1]?.source ?? '',
  );
  expect(shell).not.toContain('@ankhorage/surface');
  expect(shell).toContain("import { runtimeComponentRegistry } from './runtimeComponentRegistry';");
  expect(shell).toContain("import { useZoraTheme, ZoraProvider } from '@ankhorage/zora';");
  expect(shell).toContain('  createExpoRuntimeEventCapabilityResolver,');
  expect(shell).toContain("} from '@ankhorage/expo-runtime/capability-bridge';");
  expect(shell).toContain("} from '@ankhorage/runtime';");
  expect(shell).toContain("import { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';");
  expect(shell).toContain(
    '      resolveEventCapability: createExpoRuntimeEventCapabilityResolver(ZORA_COMPONENT_META),',
  );
  expect(shell).not.toContain("from '@ankhorage/expo-runtime';");
  expect(shell).not.toContain('ExpoBarcodeScannerAdapter');
  expect(shell).not.toContain('createComponentRegistry');
  expect(shell).not.toContain('__COMPONENT_REGISTRY_IMPORT__');
  expect(shell).not.toContain('composeRuntimeCapabilityExecutor,\n  \n');
  expect(shell).not.toContain("@ankhorage/zora';\n\n\nimport runtimeManifest");
  expect(shell).toContain(`      <ExpoRuntimeProviders providers={["permissions"]}>
        <ManifestProvider manifest={manifest} stateAdapter={stateAdapter}>
          <RuntimeRendererConfigProvider key={guardRevision} value={runtimeConfig}>
            {children}
          </RuntimeRendererConfigProvider>
        </ManifestProvider>
      </ExpoRuntimeProviders>`);
});
test('resolves component events from the published metadata instead of local callback names', () => {
  const resolveEventCapability = createExpoRuntimeEventCapabilityResolver(ZORA_COMPONENT_META);

  expect(
    resolveEventCapability({
      eventName: 'changeText',
      node: { id: 'project-name', type: 'TextInput' },
    }),
  ).toBe('textInput.changeText');
  expect(
    resolveEventCapability({
      eventName: 'checkedChange',
      node: { id: 'checkbox', type: 'Checkbox' },
    }),
  ).toBe('checkbox.checkedChange');
  expect(
    resolveEventCapability({
      eventName: 'changeText',
      node: { id: 'view', type: 'View' },
    }),
  ).toBeUndefined();
});

test('imports adapter-backed components only through their declared public subpaths', () => {
  const result = resolveExpoRuntimeGeneratedAppScaffold(MANIFEST, {
    ...PLAN,
    runtimeAdapters: ['ExpoBarcodeScannerAdapter'],
    usesExpoRuntimeRegistry: true,
  });

  const shell = result.files.at(-1)?.source ?? '';
  expect(shell).toContain(
    "import { ExpoBarcodeScannerAdapter } from '@ankhorage/expo-runtime/barcode-scanner';",
  );
  expect(shell).toContain(
    'createComponentRegistry(runtimeComponentRegistry, { BarcodeScannerView: ExpoBarcodeScannerAdapter })',
  );
  expect(shell).toContain('  createComponentRegistry,');
  expect(shell).toContain("} from '@ankhorage/runtime';");
  expect(shell).not.toContain(
    'createComponentRegistry,\n  createExpoRuntimeEventCapabilityResolver',
  );
  expect(shell).not.toContain("from '@ankhorage/expo-runtime';");
});

function expectGeneratedFilePaths(
  files: ReturnType<typeof resolveExpoRuntimeGeneratedAppScaffold>['files'],
) {
  expect(files).toEqual([
    expect.objectContaining({ relativePath: 'package.json' }),
    expect.objectContaining({ relativePath: 'app.config.ts' }),
    expect.objectContaining({ relativePath: 'tsconfig.json' }),
    expect.objectContaining({ relativePath: 'expo-env.d.ts' }),
    expect.objectContaining({ relativePath: 'src/generated/runtimeMapMarkerImages.ts' }),
    expect.objectContaining({ relativePath: 'src/generated/runtimeMapMarkerImages.native.ts' }),
    expect.objectContaining({ relativePath: 'src/generated/runtimeMapMarkerImages.web.ts' }),
    expect.objectContaining({ relativePath: 'src/generated/runtimeNavigatorGuards.ts' }),
    expect.objectContaining({ relativePath: 'src/generated/runtimeShell.tsx' }),
  ]);
}

function expectGeneratedPackageSource(source: string) {
  expect(source).toContain('"main": "expo-router/entry"');
  expect(source).toContain(`"expo": "${EXPO_PLATFORM.runtime.expo.version}"`);
  expect(source).toContain(`"expo-updates": "${EXPO_PLATFORM.packages.updates.version}"`);
  expect(source).toContain(`"expo-image": "${EXPO_PLATFORM.packages.image.version}"`);
  expect(source).toContain(`"expo-router": "${EXPO_PLATFORM.navigation.expoRouter.version}"`);
  expect(source).toContain(`"expo-constants": "${EXPO_PLATFORM.packages.constants.version}"`);
  expect(source).toContain(`"expo-linking": "${EXPO_PLATFORM.packages.linking.version}"`);
  expect(source).toContain(`"react-native": "${EXPO_PLATFORM.runtime.reactNative.version}"`);
  expect(source).toContain(
    `"@ankhorage/expo-runtime": "${GENERATED_RUNTIME_DEPENDENCY_VERSIONS['@ankhorage/expo-runtime']}"`,
  );
  expect(source).toMatch(/"@ankhorage\/contracts": "\^31\.\d+\.\d+"/u);
  expect(source).toMatch(/"@ankhorage\/permissions": "\^0\.4\.\d+"/u);
  expect(source).toMatch(/"@ankhorage\/runtime": "\^6\.\d+\.\d+"/u);
  expect(source).not.toContain('@ankhorage/surface');
  expect(source).toMatch(/"@ankhorage\/zora": "\^36\.\d+\.\d+"/u);
  expect(source).toMatch(/"@ankhorage\/expo-runtime": "\^11\.\d+\.\d+"/u);
}

function expectGeneratedExpoConfigSource(source: string) {
  expect(source).toContain("'expo-camera'");
  expect(source).toContain("name: 'Generated App'");
  expect(source).toContain("slug: 'generated-app'");
  expect(source).toContain("permissions: ['android.permission.CAMERA']");
  expect(source).toContain("web: { output: 'static' }");
}

function expectGeneratedExpoConfigPackageConsistency(packageSource: string, configSource: string) {
  const packageJson = JSON.parse(packageSource) as { dependencies: Record<string, string> };

  expect(configSource).toContain("'expo-camera'");
  expect(packageJson.dependencies['expo-camera']).toBe(EXPO_PLATFORM.packages.camera.version);
  expect(packageJson.dependencies['expo-status-bar']).toBe(
    EXPO_PLATFORM.packages.statusBar.version,
  );
  expect(packageJson.dependencies['expo-updates']).toBe(EXPO_PLATFORM.packages.updates.version);
}

test('emits the Expo Router TypeScript configuration and generated-source alias', () => {
  const result = resolveExpoRuntimeGeneratedAppScaffold(MANIFEST, PLAN);

  expect(result.files[2]?.source).toContain('"extends": "expo/tsconfig.base"');
  expect(result.files[2]?.source).toContain('"@/*": ["./src/*"]');
  expect(result.files[2]?.source).toContain(
    '"include": ["**/*.ts", "**/*.tsx", ".expo/types/**/*.ts", "expo-env.d.ts"]',
  );
});

test('emits the Auth adapter only for a manifest that explicitly configures Supabase Auth', () => {
  const result = resolveExpoRuntimeGeneratedAppScaffold(
    {
      ...MANIFEST,
      infra: {
        ...MANIFEST.infra,
        environments: {
          local: {
            ...MANIFEST.infra.environments.local,
            auth: { provider: 'supabase' },
          },
        },
      },
    },
    PLAN,
    { environment: 'local' },
  );

  expect(
    result.files.some(({ relativePath }) => relativePath === 'src/generated/runtimeAuth.ts'),
  ).toBe(true);
  expect(result.files.find(({ relativePath }) => relativePath === 'expo-env.d.ts')?.source).toBe(
    '/// <reference types="expo/types" />\n',
  );
  expect(result.files.at(-1)?.source).toContain('createAuthenticatedRuntimeOperationTransport');
  expect(result.files.at(-1)?.source).toContain('EXPO_PUBLIC_ANKH_RUNTIME_HOST_URL');
  expect(result.files.at(-1)?.source).toContain('/api/runtime/external/');
  expect(result.files.at(-1)?.source).not.toContain('zefix-credentials');
  expect(result.files[0]?.source).toContain('"@ankhorage/auth": "^0.4.0"');
  expect(result.files[0]?.source).toMatch(/"@ankhorage\/auth-supabase": "\^\d+\.\d+\.\d+"/u);
  expect(
    result.files.find(({ relativePath }) => relativePath === 'src/generated/runtimeAuth.ts')
      ?.source,
  ).toContain('createSupabaseAuthAdapter');
});

test('emits the Neon Auth adapter and same-origin broker transport for a manifest that selects Neon Auth', () => {
  const result = resolveExpoRuntimeGeneratedAppScaffold(
    {
      ...MANIFEST,
      infra: {
        ...MANIFEST.infra,
        environments: {
          local: { ...MANIFEST.infra.environments.local, auth: { provider: 'neon' } },
        },
      },
    },
    PLAN,
    { environment: 'local' },
  );
  const auth = result.files.find(
    ({ relativePath }) => relativePath === 'src/generated/runtimeAuth.ts',
  );
  const shell = result.files.find(
    ({ relativePath }) => relativePath === 'src/generated/runtimeShell.tsx',
  );
  const pkg = result.files.find(({ relativePath }) => relativePath === 'package.json');

  expect(auth?.source).toContain('createNeonAuthAdapter');
  expect(auth?.source).toContain('EXPO_PUBLIC_NEON_AUTH_URL');
  expect(auth?.source).toContain('process.env.EXPO_PUBLIC_NEON_AUTH_URL');
  expect(auth?.source).not.toContain('supabase');
  expect(pkg?.source).toContain('"@ankhorage/auth-neon": "^0.2.0"');
  expect(pkg?.source).not.toContain('auth-supabase');
  expect(shell?.source).toContain('window.location.origin');
  expect(shell?.source).toContain('createAuthenticatedRuntimeOperationTransport(runtimeAuthPort)');
  expect(shell?.source).not.toContain('zefix-credentials');
  // Declarative sign-in and sign-out execute through the Auth port, not only getSession.
  expect(auth?.source).toContain("Pick<AuthPort, 'getSession' | 'signIn' | 'signOut'>");
  expect(shell?.source).toContain('createExpoRuntimeAuthCapabilityExecutor,');
  expect(shell?.source).toContain(
    'capabilityExecutor: notifyGuardsAfterAuth(createExpoRuntimeAuthCapabilityExecutor({ authPort: runtimeAuthPort, fallback: apiCapabilityExecutor }))',
  );
  expect(shell?.source).not.toContain('accessToken: ');
});

test('selects the Auth provider from the targeted environment, not by global provider precedence', () => {
  const manifest = {
    ...MANIFEST,
    infra: {
      ...MANIFEST.infra,
      environments: {
        local: { ...MANIFEST.infra.environments.local, auth: { provider: 'supabase' as const } },
        production: { ...MANIFEST.infra.environments.local, auth: { provider: 'neon' as const } },
      },
    },
  };
  const pick = (environment?: string) =>
    resolveExpoRuntimeGeneratedAppScaffold(
      manifest,
      PLAN,
      environment === undefined ? {} : { environment },
    ).files.find(({ relativePath }) => relativePath === 'src/generated/runtimeAuth.ts')?.source;

  expect(pick('local')).toContain('createSupabaseAuthAdapter');
  expect(pick('production')).toContain('createNeonAuthAdapter');
  expect(pick('missing')).toBeUndefined();
  expect(pick()).toBeUndefined();
});

test('keeps the Supabase transport host explicit and emits no auth files without a provider', () => {
  const supabase = resolveExpoRuntimeGeneratedAppScaffold(
    {
      ...MANIFEST,
      infra: {
        ...MANIFEST.infra,
        environments: {
          local: { ...MANIFEST.infra.environments.local, auth: { provider: 'supabase' } },
        },
      },
    },
    PLAN,
    { environment: 'local' },
  );
  expect(supabase.files.at(-1)?.source).not.toContain('window.location.origin');
  const none = resolveExpoRuntimeGeneratedAppScaffold(MANIFEST, PLAN);
  expect(
    none.files.some(({ relativePath }) => relativePath === 'src/generated/runtimeAuth.ts'),
  ).toBe(false);
});
