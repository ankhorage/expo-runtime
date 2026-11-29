import { expect, test } from 'bun:test';

import { resolveExpoRuntimeGeneratedAppScaffold } from './generatedAppScaffold';
import { EXPO_PLATFORM } from './platform';
import type { ExpoRuntimePlan } from './resolveExpoRuntimePlan';

const MANIFEST = {
  metadata: {
    category: 'utilities_tools',
    name: 'Generated App',
    slug: 'generated-app',
    themeId: 'default',
    version: '1.2.3',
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
  expect(result.files[3]?.source ?? '').toContain(
    "import { ResponsiveProvider } from '@ankhorage/surface';",
  );
  expect(result.files[3]?.source).toContain("import { ZoraProvider } from '@ankhorage/zora';");
  expect(result.files[3]?.source).toContain(`    <ResponsiveProvider>
      <ZoraProvider>
        <ExpoRuntimeProviders providers={["permissions"]}>{children}</ExpoRuntimeProviders>
      </ZoraProvider>
    </ResponsiveProvider>`);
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
  expect(source).toContain('"@ankhorage/expo-runtime": "^7.3.0"');
  expect(source).toContain('"@ankhorage/contracts": "^26.19.0"');
  expect(source).toContain('"@ankhorage/permissions": "^0.2.64"');
  expect(source).toContain('"@ankhorage/runtime": "^5.6.4"');
  expect(source).toContain('"@ankhorage/surface": "^9.7.2"');
  expect(source).toContain('"@ankhorage/zora": "^27.2.0"');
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
