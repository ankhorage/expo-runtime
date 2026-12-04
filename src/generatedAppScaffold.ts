import type { AppManifest } from '@ankhorage/contracts';

import { resolveExpoRuntimeGeneratedAppOutput } from './generatedAppOutput';
import { GENERATED_APP_SCREEN_SOURCE_DEPENDENCIES } from './generatedAppSources';
import { resolveGeneratedAuthProvider } from './generatedAuthProvider';
import {
  createGeneratedRuntimeAuthSource,
  createGeneratedRuntimeShellSource,
} from './generatedRuntimeShellSource';
import { EXPO_PLATFORM } from './platform';
import type { ExpoRuntimePlan } from './resolveExpoRuntimePlan';

export interface ExpoRuntimeGeneratedAppScaffoldFile {
  readonly relativePath:
    | 'package.json'
    | 'app.config.ts'
    | 'expo-env.d.ts'
    | 'tsconfig.json'
    | 'src/generated/runtimeAuth.ts'
    | 'src/generated/runtimeShell.tsx';
  readonly source: string;
}

/*** Select the manifest environment whose Auth provider the generated client composes. */
export interface ExpoRuntimeGeneratedAppScaffoldOptions {
  readonly environment?: string;
}

export interface ExpoRuntimeGeneratedAppScaffold {
  readonly files: readonly ExpoRuntimeGeneratedAppScaffoldFile[];
}

/*** Emit the Runtime-owned files needed to finish a generated Expo application without writing to disk. */
export function resolveExpoRuntimeGeneratedAppScaffold(
  manifest: Pick<AppManifest, 'metadata'> & Partial<Pick<AppManifest, 'infra'>>,
  runtimePlan: ExpoRuntimePlan | undefined,
  options: ExpoRuntimeGeneratedAppScaffoldOptions = {},
): ExpoRuntimeGeneratedAppScaffold {
  const output = resolveExpoRuntimeGeneratedAppOutput(runtimePlan);
  const authProvider = resolveGeneratedAuthProvider(manifest, options.environment);

  return {
    files: [
      {
        relativePath: 'package.json',
        source: createPackageSource(manifest, {
          ...output.dependencies,
          ...GENERATED_APP_SCREEN_SOURCE_DEPENDENCIES,
          ...resolveAuthDependencies(authProvider),
        }),
      },
      {
        relativePath: 'app.config.ts',
        source: createExpoConfigSource(manifest, output.native),
      },
      {
        relativePath: 'tsconfig.json',
        source: createTypeScriptConfigSource(),
      },
      {
        relativePath: 'expo-env.d.ts',
        source: createExpoEnvironmentDeclarationSource(),
      },
      ...(authProvider === undefined
        ? []
        : [
            {
              relativePath: 'src/generated/runtimeAuth.ts' as const,
              source: createGeneratedRuntimeAuthSource(authProvider),
            },
          ]),
      {
        relativePath: 'src/generated/runtimeShell.tsx',
        source: createGeneratedRuntimeShellSource(
          manifest,
          runtimePlan?.providers ?? [],
          runtimePlan?.runtimeAdapters ?? [],
          options.environment,
        ),
      },
    ],
  };
}

/*** Render the Expo Router TypeScript project boundary, including the generated-source alias. */
function createTypeScriptConfigSource(): string {
  return `{
  "extends": "expo/tsconfig.base",
  "compilerOptions": {
    "strict": true,
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["**/*.ts", "**/*.tsx", ".expo/types/**/*.ts", "expo-env.d.ts"]
}
`;
}

/*** Render Expo's canonical process environment declaration for generated public build variables. */
function createExpoEnvironmentDeclarationSource(): string {
  return '/// <reference types="expo/types" />\n';
}

/*** Render the independently installable Expo Router package boundary for one generated application. */
function createPackageSource(
  manifest: Pick<AppManifest, 'metadata'>,
  dependencies: Readonly<Record<string, string>>,
): string {
  return `${JSON.stringify(
    {
      name: manifest.metadata.slug,
      version: manifest.metadata.version,
      private: true,
      type: 'module',
      main: 'expo-router/entry',
      dependencies: {
        ...dependencies,
        '@ankhorage/expo-runtime': '^7.8.3',
        '@expo/metro-runtime': EXPO_PLATFORM.packages.metroRuntime.version,
        expo: EXPO_PLATFORM.runtime.expo.version,
        'expo-updates': EXPO_PLATFORM.packages.updates.version,
        'expo-router': EXPO_PLATFORM.navigation.expoRouter.version,
        react: EXPO_PLATFORM.runtime.react.version,
        'react-dom': EXPO_PLATFORM.runtime.reactDom.version,
        'react-native': EXPO_PLATFORM.runtime.reactNative.version,
        'react-native-safe-area-context': EXPO_PLATFORM.navigation.safeArea.version,
        'react-native-screens': EXPO_PLATFORM.navigation.screens.version,
        'react-native-web': EXPO_PLATFORM.runtime.reactNativeWeb.version,
      },
    },
    null,
    2,
  )}\n`;
}

/*** Render the native Expo configuration fragment from Runtime's resolved plugin and permission plan. */
function createExpoConfigSource(
  manifest: Pick<AppManifest, 'metadata'>,
  native: ReturnType<typeof resolveExpoRuntimeGeneratedAppOutput>['native'],
): string {
  return `export default {
  expo: {
    name: ${toSourceStringLiteral(manifest.metadata.name)},
    slug: ${toSourceStringLiteral(manifest.metadata.slug)},
    scheme: ${toSourceStringLiteral(manifest.metadata.slug)},
    android: {
      permissions: ${createSourceStringArray(native.androidPermissions)},
    },
    plugins: ${createConfigPluginSource(native.configPlugins)},
  },
} as const;\n`;
}

/*** Render a generated TypeScript string without relying on consumer-local formatting. */
function toSourceStringLiteral(value: string): string {
  return `'${value.replaceAll('\\', '\\\\').replaceAll("'", "\\'")}'`;
}

/*** Render the bounded string arrays used by Expo's generated configuration. */
function createSourceStringArray(values: readonly string[]): string {
  return `[${values.map(toSourceStringLiteral).join(', ')}]`;
}

/*** Render Runtime's bounded Expo plugin declarations in canonical TypeScript source form. */
function createConfigPluginSource(
  plugins: ReturnType<typeof resolveExpoRuntimeGeneratedAppOutput>['native']['configPlugins'],
): string {
  const compact = `[${plugins.map(createCompactConfigPluginSource).join(', ')}]`;
  if (`    plugins: ${compact},`.length <= 100) return compact;
  return `[\n${plugins.map(createExpandedConfigPluginSource).join('\n')}\n    ]`;
}

/*** Render one Expo plugin declaration when it fits on the generated property line. */
function createCompactConfigPluginSource(
  plugin: ReturnType<
    typeof resolveExpoRuntimeGeneratedAppOutput
  >['native']['configPlugins'][number],
): string {
  if (typeof plugin === 'string') return toSourceStringLiteral(plugin);
  const [name, options] = plugin;
  return `[${toSourceStringLiteral(name)}, { ${Object.entries(options)
    .map(
      ([key, value]) =>
        `${key}: ${typeof value === 'string' ? toSourceStringLiteral(value) : value}`,
    )
    .join(', ')} }]`;
}

/*** Render one Expo plugin declaration beneath a wrapped generated property line. */
function createExpandedConfigPluginSource(
  plugin: ReturnType<
    typeof resolveExpoRuntimeGeneratedAppOutput
  >['native']['configPlugins'][number],
): string {
  if (typeof plugin === 'string') return `      ${toSourceStringLiteral(plugin)},`;
  const [name, options] = plugin;
  return `      [\n        ${toSourceStringLiteral(name)},\n        { ${Object.entries(options)
    .map(
      ([key, value]) =>
        `${key}: ${typeof value === 'string' ? toSourceStringLiteral(value) : value}`,
    )
    .join(', ')} },\n      ],`;
}

/*** Select the released standalone Auth adapter packages composed into the generated client. */
function resolveAuthDependencies(
  authProvider: ReturnType<typeof resolveGeneratedAuthProvider>,
): Readonly<Record<string, string>> {
  if (authProvider === 'neon') {
    return { '@ankhorage/auth': '^0.3.0', '@ankhorage/auth-neon': '^0.2.0' };
  }
  return authProvider === 'supabase'
    ? { '@ankhorage/auth': '^0.3.0', '@ankhorage/auth-supabase': '^2.1.1' }
    : {};
}
