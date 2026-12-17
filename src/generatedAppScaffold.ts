import type { AppManifest } from '@ankhorage/contracts';

import { GENERATED_RUNTIME_DEPENDENCY_VERSIONS } from './expoRuntimePlanningMetadata';
import { resolveExpoRuntimeGeneratedAppOutput } from './generatedAppOutput';
import { GENERATED_APP_SCREEN_SOURCE_DEPENDENCIES } from './generatedAppSources';
import { resolveGeneratedAuthProvider } from './generatedAuthProvider';
import { resolveExpoRuntimeExpoProjectSources } from './generatedExpoProjectSources';
import {
  createGeneratedRuntimeAuthSource,
  createGeneratedRuntimeShellSource,
} from './generatedRuntimeShellSource';
import type { ExpoRuntimeGeneratedAppComponentRegistryEntry } from './generatedZoraComponentRegistrySource';
import { EXPO_PLATFORM } from './platform';
import type { ExpoRuntimePlan } from './resolveExpoRuntimePlan';

export interface ExpoRuntimeGeneratedAppScaffoldFile {
  readonly relativePath:
    | 'app.config.ts'
    | 'expo-env.d.ts'
    | 'package.json'
    | 'src/generated/runtimeAuth.ts'
    | 'src/generated/runtimeShell.tsx'
    | 'tsconfig.json';
  readonly source: string;
}

/*** Select the manifest environment whose Auth provider the generated client composes. */
export interface ExpoRuntimeGeneratedAppScaffoldOptions {
  /** Explicit static application-owned registry entries composed with manifest-selected ZORA components. */
  readonly componentRegistryEntries?: readonly ExpoRuntimeGeneratedAppComponentRegistryEntry[];
  readonly environment?: string;
}

export interface ExpoRuntimeGeneratedAppScaffold {
  readonly files: readonly ExpoRuntimeGeneratedAppScaffoldFile[];
}

/*** Emit the Runtime-owned files needed to finish a generated Expo application without writing to disk. */
export function resolveExpoRuntimeGeneratedAppScaffold(
  manifest: Pick<AppManifest, 'metadata'> & Partial<Pick<AppManifest, 'infra' | 'screens'>>,
  runtimePlan: ExpoRuntimePlan | undefined,
  options: ExpoRuntimeGeneratedAppScaffoldOptions = {},
): ExpoRuntimeGeneratedAppScaffold {
  const output = resolveExpoRuntimeGeneratedAppOutput(runtimePlan);
  const authProvider = resolveGeneratedAuthProvider(manifest, options.environment);

  return {
    files: createGeneratedAppScaffoldFiles(manifest, runtimePlan, options, output, authProvider),
  };
}

/*** Assemble the deterministic manifest-owned file inventory after planning and Auth selection. */
function createGeneratedAppScaffoldFiles(
  manifest: Pick<AppManifest, 'metadata'> & Partial<Pick<AppManifest, 'infra' | 'screens'>>,
  runtimePlan: ExpoRuntimePlan | undefined,
  options: ExpoRuntimeGeneratedAppScaffoldOptions,
  output: ReturnType<typeof resolveExpoRuntimeGeneratedAppOutput>,
  authProvider: ReturnType<typeof resolveGeneratedAuthProvider>,
): readonly ExpoRuntimeGeneratedAppScaffoldFile[] {
  const project = resolveExpoRuntimeExpoProjectSources(manifest.metadata, {
    ...output.dependencies,
    ...GENERATED_APP_SCREEN_SOURCE_DEPENDENCIES,
    ...resolveAuthDependencies(authProvider),
    '@ankhorage/expo-runtime': GENERATED_RUNTIME_DEPENDENCY_VERSIONS['@ankhorage/expo-runtime'],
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
        options.componentRegistryEntries,
      ),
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
): Readonly<Record<string, string>> {
  if (authProvider === 'neon') {
    return { '@ankhorage/auth': '^0.3.0', '@ankhorage/auth-neon': '^0.2.0' };
  }
  return authProvider === 'supabase'
    ? { '@ankhorage/auth': '^0.3.0', '@ankhorage/auth-supabase': '^2.1.1' }
    : {};
}
