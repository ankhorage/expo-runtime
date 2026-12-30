import type { AppManifest } from '@ankhorage/contracts';

import { GENERATED_RUNTIME_DEPENDENCY_VERSIONS } from './expoRuntimePlanningMetadata';
import { resolveExpoRuntimeGeneratedAppOutput } from './generatedAppOutput';
import { GENERATED_APP_SCREEN_SOURCE_DEPENDENCIES } from './generatedAppSources';
import { resolveGeneratedAuthProvider } from './generatedAuthProvider';
import { resolveExpoRuntimeExpoProjectSources } from './generatedExpoProjectSources';
import { resolveGeneratedCognitoConfiguration } from './generatedRuntimeAuthSource';
import { createGeneratedRuntimeMapMarkerImagesSource } from './generatedRuntimeMapMarkerImagesSource';
import { createGeneratedRuntimeNavigatorGuardsSource } from './generatedRuntimeNavigatorGuardsSource';
import {
  createGeneratedRuntimeAuthSource,
  createGeneratedRuntimeShellSource,
  resolveGeneratedProtectedSessionConfiguration,
} from './generatedRuntimeShellSource';
import { resolveGeneratedRuntimeStatePersistenceDependencies } from './generatedRuntimeStatePersistenceDependencies';
import type { ExpoRuntimeGeneratedAppComponentRegistryEntry } from './generatedZoraComponentRegistrySource';
import { EXPO_PLATFORM } from './platform';
import type { ExpoRuntimePlan } from './resolveExpoRuntimePlan';
import type { ExpoRuntimeGeneratedAppHostExtensions } from './types/generatedRuntimeHostExtensions';
import type { ExpoRuntimeOperationInvalidationTarget } from './types/operationInvalidation';

const SAME_ORIGIN_EXPO_RUNTIME_VERSION = '^11.10.0';

export interface ExpoRuntimeGeneratedAppScaffoldFile {
  readonly relativePath:
    | 'app.config.ts'
    | 'expo-env.d.ts'
    | 'package.json'
    | 'src/generated/runtimeAuth.native.ts'
    | 'src/generated/runtimeAuth.ts'
    | 'src/generated/runtimeAuth.web.ts'
    | 'src/generated/runtimeMapMarkerImages.native.ts'
    | 'src/generated/runtimeMapMarkerImages.ts'
    | 'src/generated/runtimeMapMarkerImages.web.ts'
    | 'src/generated/runtimeNavigatorGuards.ts'
    | 'src/generated/runtimeShell.tsx'
    | 'tsconfig.json';
  readonly source: string;
}

/*** Select the manifest environment whose Auth provider the generated client composes. */
export interface ExpoRuntimeGeneratedAppScaffoldOptions extends ExpoRuntimeGeneratedAppHostExtensions {
  /** Explicit static application-owned registry entries composed with manifest-selected ZORA components. */
  readonly componentRegistryEntries?: readonly ExpoRuntimeGeneratedAppComponentRegistryEntry[];
  readonly environment?: string;
  /***
   * Subscribe the generated Runtime shell to one declared internal API's invalidation stream.
   * Ignored unless the shell has a route to it: the local host, or a configured Auth provider.
   */
  readonly operationInvalidationSubscription?: ExpoRuntimeOperationInvalidationTarget;
}

export interface ExpoRuntimeGeneratedAppScaffold {
  readonly files: readonly ExpoRuntimeGeneratedAppScaffoldFile[];
}

/*** Emit the Runtime-owned files needed to finish a generated Expo application without writing to disk. */
export function resolveExpoRuntimeGeneratedAppScaffold(
  manifest: Pick<AppManifest, 'metadata'> &
    Partial<Pick<AppManifest, 'deviceAuthentication' | 'infra' | 'localStores' | 'screens'>>,
  runtimePlan: ExpoRuntimePlan | undefined,
  options: ExpoRuntimeGeneratedAppScaffoldOptions = {},
): ExpoRuntimeGeneratedAppScaffold {
  const output = resolveExpoRuntimeGeneratedAppOutput(runtimePlan);
  const authProvider = resolveGeneratedAuthProvider(manifest, options.environment);
  const protectedSession = resolveGeneratedProtectedSessionConfiguration(manifest, authProvider);
  const cognito = resolveGeneratedCognitoConfiguration(manifest, options.environment);

  return {
    files: createGeneratedAppScaffoldFiles(
      manifest,
      runtimePlan,
      options,
      output,
      authProvider,
      cognito,
      protectedSession,
    ),
  };
}

/*** Assemble the deterministic manifest-owned file inventory after planning and Auth selection. */
function createGeneratedAppScaffoldFiles(
  manifest: Pick<AppManifest, 'metadata'> &
    Partial<Pick<AppManifest, 'deviceAuthentication' | 'infra' | 'localStores' | 'screens'>>,
  runtimePlan: ExpoRuntimePlan | undefined,
  options: ExpoRuntimeGeneratedAppScaffoldOptions,
  output: ReturnType<typeof resolveExpoRuntimeGeneratedAppOutput>,
  authProvider: ReturnType<typeof resolveGeneratedAuthProvider>,
  cognito: ReturnType<typeof resolveGeneratedCognitoConfiguration>,
  protectedSession: ReturnType<typeof resolveGeneratedProtectedSessionConfiguration>,
): readonly ExpoRuntimeGeneratedAppScaffoldFile[] {
  const project = resolveExpoRuntimeExpoProjectSources(manifest.metadata, {
    ...output.dependencies,
    ...GENERATED_APP_SCREEN_SOURCE_DEPENDENCIES,
    ...resolveGeneratedRuntimeStatePersistenceDependencies(manifest),
    ...resolveAuthDependencies(authProvider, protectedSession !== undefined),
    '@ankhorage/expo-runtime': resolveExpoRuntimeVersion(options),
    'expo-status-bar': EXPO_PLATFORM.packages.statusBar.version,
    'expo-updates': EXPO_PLATFORM.packages.updates.version,
  });

  return [
    { relativePath: 'package.json', source: project.packageSource },
    {
      relativePath: 'app.config.ts',
      source: createExpoConfigSource(manifest, output.native),
    },
    { relativePath: 'tsconfig.json', source: project.typeScriptConfigSource },
    { relativePath: 'expo-env.d.ts', source: project.expoEnvironmentDeclarationSource },
    ...createGeneratedAuthFiles(authProvider, protectedSession, cognito),
    ...createGeneratedRuntimeMapMarkerImagesSource(),
    {
      relativePath: 'src/generated/runtimeNavigatorGuards.ts',
      source: createGeneratedRuntimeNavigatorGuardsSource(authProvider !== undefined),
    },
    {
      relativePath: 'src/generated/runtimeShell.tsx',
      source: createGeneratedRuntimeShellSource(
        manifest,
        runtimePlan?.providers ?? [],
        runtimePlan?.runtimeAdapters ?? [],
        options.environment,
        {
          applicationBindingContext: options.applicationBindingContext,
          applicationCapabilityExecutor: options.applicationCapabilityExecutor,
          operationInvalidationSubscription: options.operationInvalidationSubscription,
          sameOriginInternalApiIds: options.sameOriginInternalApiIds,
        },
      ),
    },
  ];
}

/*** Require the release that publishes the same-origin transport only for shells that import it. */
function resolveExpoRuntimeVersion(options: ExpoRuntimeGeneratedAppScaffoldOptions): string {
  return (options.sameOriginInternalApiIds?.length ?? 0) > 0
    ? SAME_ORIGIN_EXPO_RUNTIME_VERSION
    : GENERATED_RUNTIME_DEPENDENCY_VERSIONS['@ankhorage/expo-runtime'];
}

/*** Emit platform-specific Auth sources only when the selected manifest environment configures Auth. */
function createGeneratedAuthFiles(
  authProvider: ReturnType<typeof resolveGeneratedAuthProvider>,
  protectedSession: ReturnType<typeof resolveGeneratedProtectedSessionConfiguration>,
  cognito: ReturnType<typeof resolveGeneratedCognitoConfiguration>,
): readonly ExpoRuntimeGeneratedAppScaffoldFile[] {
  if (authProvider === undefined) return [];
  if (protectedSession === undefined) {
    return [
      {
        relativePath: 'src/generated/runtimeAuth.ts',
        source: createGeneratedRuntimeAuthSource(authProvider),
      },
    ];
  }
  return [
    {
      relativePath: 'src/generated/runtimeAuth.native.ts',
      source: createGeneratedRuntimeAuthSource(authProvider, protectedSession, cognito),
    },
    {
      relativePath: 'src/generated/runtimeAuth.web.ts',
      source: createGeneratedRuntimeAuthSource(authProvider),
    },
  ];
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
    web: { output: 'static' },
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
  protectedSession: boolean,
): Readonly<Record<string, string>> {
  if (authProvider === 'neon') {
    return { '@ankhorage/auth': '^0.3.0', '@ankhorage/auth-neon': '^0.2.0' };
  }
  if (authProvider === 'cognito') {
    return protectedSession
      ? {
          '@ankhorage/auth': '^0.4.0',
          '@ankhorage/auth-cognito': '^0.4.0',
          '@ankhorage/store-secure-store': '^0.2.0',
          '@aws-sdk/client-cognito-identity-provider': '^3.1194.0',
          'expo-secure-store': EXPO_PLATFORM.packages.secureStore.version,
          jose: '^6.1.3',
          'react-native-nitro-modules': '^0.36.5',
          'react-native-quick-base64': '^3.0.0',
          'react-native-quick-crypto': '^1.1.11',
        }
      : { '@ankhorage/auth': '^0.4.0', '@ankhorage/auth-cognito': '^0.4.0' };
  }
  return authProvider === 'supabase'
    ? {
        '@ankhorage/auth': '^0.4.0',
        '@ankhorage/auth-supabase': '^2.3.19',
        ...(protectedSession
          ? {
              '@ankhorage/store-secure-store': '^0.2.0',
              'expo-secure-store': EXPO_PLATFORM.packages.secureStore.version,
            }
          : {}),
      }
    : {};
}
