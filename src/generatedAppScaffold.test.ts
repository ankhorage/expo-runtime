import type { AppManifest } from '@ankhorage/contracts';
import { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';
import { expect, test } from 'bun:test';

import { createExpoRuntimeEventCapabilityResolver } from './capabilityBridge';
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
  dependencies: [{ name: 'expo-camera', version: '~57.0.6', reasons: [] }],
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

  expect(result).toEqual(resolveExpoRuntimeGeneratedAppScaffold(MANIFEST, PLAN));
  expectGeneratedFilePaths(result.files);
  expectGeneratedPackageSource(result.files[0]?.source ?? '');
  expectGeneratedExpoConfigSource(result.files[1]?.source ?? '');
  expect(result.files[3]?.source ?? '').not.toContain('@ankhorage/surface');
  expect(result.files[3]?.source).toContain(
    "import { createZoraComponentRegistry, ZoraProvider } from '@ankhorage/zora';",
  );
  expect(result.files[3]?.source).toContain(
    "import { createExpoRuntimeEventCapabilityResolver } from '@ankhorage/expo-runtime/capability-bridge';",
  );
  expect(result.files[3]?.source).toContain(
    "import { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';",
  );
  expect(result.files[3]?.source).toContain(
    'const resolveEventCapability = createExpoRuntimeEventCapabilityResolver(ZORA_COMPONENT_META);',
  );
  expect(result.files[3]?.source).toContain('      resolveEventCapability,');
  expect(result.files[3]?.source).not.toContain("from '@ankhorage/expo-runtime';");
  expect(result.files[3]?.source).not.toContain('ExpoBarcodeScannerAdapter');
  expect(result.files[3]?.source).not.toContain('createComponentRegistry');
  expect(result.files[3]?.source).not.toContain("@ankhorage/zora';\n\n\nimport runtimeManifest");
  expect(result.files[3]?.source).toContain(`    <ZoraProvider>
      <ExpoRuntimeProviders providers={["permissions"]}>
        <RuntimeRendererConfigProvider value={runtimeConfig}>
          {children}
        </RuntimeRendererConfigProvider>
      </ExpoRuntimeProviders>
    </ZoraProvider>`);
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
    'createComponentRegistry(createZoraComponentRegistry(), { BarcodeScannerView: ExpoBarcodeScannerAdapter })',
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
    expect.objectContaining({ relativePath: 'src/generated/runtimeShell.tsx' }),
  ]);
}

function expectGeneratedPackageSource(source: string) {
  expect(source).toContain('"main": "expo-router/entry"');
  expect(source).toContain(`"expo": "${EXPO_PLATFORM.runtime.expo.version}"`);
  expect(source).toContain(`"expo-router": "${EXPO_PLATFORM.navigation.expoRouter.version}"`);
  expect(source).toContain(`"react-native": "${EXPO_PLATFORM.runtime.reactNative.version}"`);
  expect(source).toContain('"@ankhorage/expo-runtime": "^7.8.3"');
  expect(source).toContain('"@ankhorage/contracts": "^27.0.0"');
  expect(source).toContain('"@ankhorage/permissions": "^0.2.64"');
  expect(source).toContain('"@ankhorage/runtime": "^5.7.7"');
  expect(source).not.toContain('@ankhorage/surface');
  expect(source).toContain('"@ankhorage/zora": "^28.5.0"');
}

function expectGeneratedExpoConfigSource(source: string) {
  expect(source).toContain('"expo-camera"');
  expect(source).toContain('name: "Generated App"');
  expect(source).toContain('slug: "generated-app"');
}

test('emits the Expo Router TypeScript configuration and generated-source alias', () => {
  const result = resolveExpoRuntimeGeneratedAppScaffold(MANIFEST, PLAN);

  expect(result.files[2]?.source).toContain('"extends": "expo/tsconfig.base"');
  expect(result.files[2]?.source).toContain('"@/*": [');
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
  );

  expect(
    result.files.some(({ relativePath }) => relativePath === 'src/generated/runtimeAuth.ts'),
  ).toBe(true);
  expect(result.files.at(-1)?.source).toContain('createAuthenticatedRuntimeOperationTransport');
  expect(result.files.at(-1)?.source).toContain('EXPO_PUBLIC_ANKH_RUNTIME_HOST_URL');
  expect(result.files.at(-1)?.source).toContain('/api/runtime/external/');
  expect(result.files.at(-1)?.source).not.toContain('zefix-credentials');
  expect(result.files[0]?.source).toContain('"@ankhorage/auth": "^0.3.0"');
  expect(result.files[3]?.source).toContain('createSupabaseAuthAdapter');
});
