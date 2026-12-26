import type {
  AppManifest,
  NavigatorGenerationBindings,
  NavigatorNode,
  NavigatorScreenModule,
} from '@ankhorage/contracts';

import { getExpoBundledMediaRegistrySource } from './bundledMediaRegistrySource';
import { createGeneratedRuntimeComponentRegistrySource } from './createGeneratedRuntimeComponentRegistrySource';
import {
  type ExpoRuntimeGeneratedAppOutputPlan,
  resolveExpoRuntimeGeneratedAppOutput,
} from './generatedAppOutput';
import { createGeneratedRuntimeShellBindingNames } from './generatedRuntimeShellBindingNames';
import { resolveGeneratedRuntimeStatePersistenceDependencies } from './generatedRuntimeStatePersistenceDependencies';
import { isStaticModuleSpecifier } from './generatedSourceValidation';
import type { ExpoRuntimeGeneratedAppComponentRegistryEntry } from './generatedZoraComponentRegistrySource';
import { renderGeneratedSourceImports } from './renderGeneratedSourceImports';
import type { ExpoRuntimePlan } from './resolveExpoRuntimePlan';

/** Dependencies required by the Runtime-owned generated screen and provider-shell sources. */
export const GENERATED_APP_SCREEN_SOURCE_DEPENDENCIES = {
  '@ankhorage/contracts': '^31.2.0',
  '@ankhorage/permissions': '^0.4.24',
  '@ankhorage/runtime': '^6.8.11',
  '@ankhorage/zora': '^36.0.3',
  'expo-local-authentication': '~58.0.3',
} as const;

export interface ExpoRuntimeGeneratedAppSourceFile {
  readonly relativePath: string;
  readonly source: string;
}

export interface ExpoRuntimeGeneratedAppSourceDiagnostic {
  readonly code:
    'invalid-bundled-media-path' | 'invalid-manifest-module-specifier' | 'missing-manifest-screen';
  readonly message: string;
  readonly severity: 'error';
  readonly screenId?: string;
}

export interface ExpoRuntimeGeneratedAppSources extends ExpoRuntimeGeneratedAppOutputPlan {
  readonly diagnostics: readonly ExpoRuntimeGeneratedAppSourceDiagnostic[];
  readonly files: readonly ExpoRuntimeGeneratedAppSourceFile[];
  readonly navigatorBindings: NavigatorGenerationBindings;
}

export interface ResolveExpoRuntimeGeneratedAppSourcesOptions {
  /** Static module specifier through which the caller exposes its immutable manifest. */
  readonly manifestModuleSpecifier: string;
  /** Static module specifier Navigator uses to import the generated manifest screen exports. */
  readonly screenModuleSpecifier: string;
  /** Explicit static application-owned registry entries composed with manifest-selected ZORA components. */
  readonly componentRegistryEntries?: readonly ExpoRuntimeGeneratedAppComponentRegistryEntry[];
}

/***
 * Emit the Runtime-owned, filesystem-independent source module and Navigator screen bindings for one manifest.
 *
 * The caller owns manifest materialization and file writes. This boundary intentionally emits no Authoring
 * routes: unresolved `/ankh` routes remain the responsibility of their published owner.
 */
export function resolveExpoRuntimeGeneratedAppSources(
  manifest: AppManifest,
  runtimePlan: ExpoRuntimePlan | undefined,
  options: ResolveExpoRuntimeGeneratedAppSourcesOptions,
): ExpoRuntimeGeneratedAppSources {
  const output = resolveExpoRuntimeGeneratedAppOutput(runtimePlan);
  const diagnostics = collectDiagnostics(manifest, options);
  const screenIds = collectNavigatorScreenIds(manifest.navigator);
  const navigatorBindings = createNavigatorBindings(screenIds, options.screenModuleSpecifier);

  return {
    ...output,
    dependencies: {
      ...output.dependencies,
      ...GENERATED_APP_SCREEN_SOURCE_DEPENDENCIES,
      ...resolveGeneratedRuntimeStatePersistenceDependencies(manifest),
    },
    diagnostics,
    files:
      diagnostics.length === 0
        ? [
            {
              relativePath: 'src/generated/runtimeComponentRegistry.tsx',
              source: createGeneratedRuntimeComponentRegistrySource(
                manifest,
                options.componentRegistryEntries,
                createGeneratedRuntimeComponentRegistryBindingNames(manifest),
              ),
            },
            {
              relativePath: 'src/generated/runtimeManifestScreens.tsx',
              source: createRuntimeManifestScreensSource(manifest, options.manifestModuleSpecifier),
            },
            {
              relativePath: 'src/generated/runtimeBundledMedia.ts',
              source: getExpoBundledMediaRegistrySource(collectBundledMediaEntries(manifest)),
            },
            {
              relativePath: 'src/generated/runtimeNavigatorAppearance.ts',
              source: createRuntimeNavigatorAppearanceSource(options.manifestModuleSpecifier),
            },
          ]
        : [],
    navigatorBindings: diagnostics.length === 0 ? navigatorBindings : { guards: {}, screens: {} },
  };
}

/*** Collect every manifest screen identity that Navigator can render or reference as a native accessory. */
function collectNavigatorScreenIds(navigator: NavigatorNode): readonly string[] {
  return Array.from(collectNavigatorScreenIdSet(navigator)).sort();
}

/*** Traverse one navigator subtree without treating unowned Authoring paths as Runtime screens. */
function collectNavigatorScreenIdSet(navigator: NavigatorNode): ReadonlySet<string> {
  const screenIds = new Set<string>();
  for (const route of navigator.routes) {
    if (route.screenId !== undefined) screenIds.add(route.screenId);
    if (route.navigator !== undefined) {
      for (const screenId of collectNavigatorScreenIdSet(route.navigator)) screenIds.add(screenId);
    }
  }
  if (navigator.type === 'split-view') {
    screenIds.add(navigator.columns.primary.screenId);
    if (navigator.columns.supplementary !== undefined) {
      screenIds.add(navigator.columns.supplementary.screenId);
    }
    if (navigator.inspector !== undefined) screenIds.add(navigator.inspector.screenId);
  }
  if (navigator.type === 'tabs' && navigator.implementation === 'native') {
    if (navigator.bottomAccessory !== undefined) screenIds.add(navigator.bottomAccessory.screenId);
  }
  return screenIds;
}

/*** Report invalid caller module bindings and every Navigator screen that the manifest does not define. */
function collectDiagnostics(
  manifest: AppManifest,
  options: ResolveExpoRuntimeGeneratedAppSourcesOptions,
): readonly ExpoRuntimeGeneratedAppSourceDiagnostic[] {
  const invalidSpecifierDiagnostics: ExpoRuntimeGeneratedAppSourceDiagnostic[] = [
    ['manifestModuleSpecifier', options.manifestModuleSpecifier] as const,
    ['screenModuleSpecifier', options.screenModuleSpecifier] as const,
  ].flatMap(([name, value]) =>
    isStaticModuleSpecifier(value)
      ? []
      : [
          {
            code: 'invalid-manifest-module-specifier',
            severity: 'error',
            message: `${name} must be a non-empty static module specifier.`,
          } satisfies ExpoRuntimeGeneratedAppSourceDiagnostic,
        ],
  );
  const missingScreenDiagnostics: ExpoRuntimeGeneratedAppSourceDiagnostic[] =
    collectNavigatorScreenIds(manifest.navigator)
      .filter((screenId) => !Object.hasOwn(manifest.screens, screenId))
      .map(
        (screenId) =>
          ({
            code: 'missing-manifest-screen',
            severity: 'error',
            screenId,
            message: `Navigator references manifest screen '${screenId}', but no matching manifest screen exists.`,
          }) satisfies ExpoRuntimeGeneratedAppSourceDiagnostic,
      );
  const invalidBundledMediaDiagnostics = collectInvalidBundledMediaDiagnostics(manifest);
  return [
    ...invalidSpecifierDiagnostics,
    ...missingScreenDiagnostics,
    ...invalidBundledMediaDiagnostics,
  ].sort((left, right) =>
    `${left.code}\0${left.screenId ?? ''}\0${left.message}`.localeCompare(
      `${right.code}\0${right.screenId ?? ''}\0${right.message}`,
    ),
  );
}

/*** Refuse static imports that escape the application-owned image directory. */
function collectInvalidBundledMediaDiagnostics(
  manifest: AppManifest,
): readonly ExpoRuntimeGeneratedAppSourceDiagnostic[] {
  return Object.values(manifest.media?.assets ?? {})
    .filter((asset) => asset.source.kind === 'bundled' && !isBundledMediaPath(asset.source.path))
    .map(
      (asset) =>
        ({
          code: 'invalid-bundled-media-path',
          severity: 'error',
          message: `Bundled media '${asset.id}' must use an assets/images/ path.`,
        }) satisfies ExpoRuntimeGeneratedAppSourceDiagnostic,
    );
}

/*** Keep generated static asset imports inside the application-owned image directory. */
function isBundledMediaPath(path: string): boolean {
  return path.startsWith('assets/images/') && !path.includes('..') && !path.includes('\\');
}

/*** Map portable bundled manifest media onto static Expo module imports. */
function collectBundledMediaEntries(manifest: AppManifest) {
  return Object.values(manifest.media?.assets ?? {}).flatMap((asset) =>
    asset.source.kind === 'bundled'
      ? [{ path: asset.source.path, requirePath: `../../${asset.source.path}` }]
      : [],
  );
}

/*** Map each actual Navigator screen identity onto a stable named export in the generated Runtime module. */
function createNavigatorBindings(
  screenIds: readonly string[],
  screenModuleSpecifier: string,
): NavigatorGenerationBindings {
  return {
    brandingMediaResolver: {
      exportName: 'resolveNavigatorBrandingMedia',
      module: '@/generated/runtimeNavigatorAppearance',
    },
    guards: {},
    screens: Object.fromEntries(
      screenIds.map((screenId, index) => [
        screenId,
        {
          module: screenModuleSpecifier,
          exportName: getManifestScreenExportName(index),
        } satisfies NavigatorScreenModule,
      ]),
    ),
    themeRoleResolver: {
      exportName: 'resolveNavigatorThemeRole',
      module: '@/generated/runtimeNavigatorAppearance',
    },
  };
}

/*** Produce a safe export name independently of user-authored screen identifiers. */
function getManifestScreenExportName(index: number): string {
  return `ManifestScreen${index}`;
}

/*** Render one validated generator value as a Prettier-stable TypeScript string literal. */
function toSingleQuotedSourceLiteral(value: string): string {
  return `'${value.replaceAll('\\', '\\\\').replaceAll("'", "\\'")}'`;
}

/*** Render the one Runtime-owned module whose exports bind Navigator routes to actual manifest screens. */
function createRuntimeManifestScreensSource(
  manifest: AppManifest,
  manifestModuleSpecifier: string,
): string {
  const screenIds = collectNavigatorScreenIds(manifest.navigator);
  const exports = screenIds
    .map(
      (screenId, index) =>
        `export const ${getManifestScreenExportName(index)} = createManifestScreen(${toSingleQuotedSourceLiteral(screenId)});`,
    )
    .join('\n');
  const imports = renderGeneratedSourceImports([
    "import type { AppManifest } from '@ankhorage/contracts';",
    "import { RuntimeScreen } from '@ankhorage/runtime';",
    `import runtimeManifest from ${toSingleQuotedSourceLiteral(manifestModuleSpecifier)};`,
    "import { runtimeComponentRegistry } from './runtimeComponentRegistry';",
  ]);
  return `${imports}

const manifest: AppManifest = runtimeManifest;

function createManifestScreen(screenId: string) {
  const screen = Object.entries(manifest.screens).find(([id]) => id === screenId)?.[1];
  if (screen === undefined) {
    throw new Error(\`Generated Runtime screen binding is missing manifest screen '\${screenId}'.\`);
  }
  return function ManifestScreen() {
    return <RuntimeScreen manifest={manifest} registry={runtimeComponentRegistry} screen={screen} />;
  };
}

${exports}
`;
}

/*** Reserve every generated screen and shell binding from application component registry entries. */
function createGeneratedRuntimeComponentRegistryBindingNames(
  manifest: AppManifest,
): ReadonlySet<string> {
  const screenIds = collectNavigatorScreenIds(manifest.navigator);
  return new Set([
    ...createGeneratedRuntimeShellBindingNames(true, true),
    'AppManifest',
    'RuntimeScreen',
    'createZoraComponentRegistry',
    'runtimeManifest',
    'manifest',
    'runtimeComponentRegistry',
    'createManifestScreen',
    ...screenIds.map((_, index) => getManifestScreenExportName(index)),
  ]);
}

/*** Render Navigator's semantic appearance resolvers from the immutable active ZORA theme and media registry. */
function createRuntimeNavigatorAppearanceSource(manifestModuleSpecifier: string): string {
  const imports = renderGeneratedSourceImports([
    "import type { MediaAssetReference } from '@ankhorage/contracts';",
    "import type { NavigationThemeRoleReference } from '@ankhorage/contracts/navigator';",
    "import { createExpoBundledMediaResolver } from '@ankhorage/expo-runtime/bundled-media';",
    "import { compileZoraTheme } from '@ankhorage/zora/theme';",
    `import runtimeManifest from ${toSingleQuotedSourceLiteral(manifestModuleSpecifier)};`,
    "import { bundledMediaRegistry } from './runtimeBundledMedia';",
  ]);
  return `${imports}

const manifest = runtimeManifest;
const activeTheme = compileZoraTheme(manifest.themes[manifest.activeThemeId])[
  manifest.activeThemeMode ?? 'light'
].surfaceTheme;
const resolveBundledMedia = createExpoBundledMediaResolver(bundledMediaRegistry);
const navigationThemeRoles: Readonly<Record<string, string>> = {
  'navigation.background': activeTheme.semantics.brand.strong,
  'navigation.disabled': activeTheme.semantics.content.disabled,
  'navigation.divider': activeTheme.semantics.brand.outline,
  'navigation.focus': activeTheme.semantics.border.focus,
  'navigation.foreground': activeTheme.semantics.brand.onStrongText,
  'navigation.hover': activeTheme.semantics.brand.hover,
  'navigation.pressed': activeTheme.semantics.brand.strong,
  'navigation.selected': activeTheme.semantics.brand.base,
};

export function resolveNavigatorThemeRole({ themeRole }: NavigationThemeRoleReference): string {
  const color = Object.entries(navigationThemeRoles).find(([role]) => role === themeRole)?.[1];
  if (color === undefined)
    throw new Error(\`Generated Navigator theme role is unsupported: '\${themeRole}'.\`);
  return color;
}

export function resolveNavigatorBrandingMedia({ mediaId }: MediaAssetReference) {
  const asset = Object.entries(manifest.media?.assets ?? {}).find(([id]) => id === mediaId)?.[1];
  if (asset === undefined)
    throw new Error(\`Generated Navigator branding media is missing: '\${mediaId}'.\`);
  const source = resolveBundledMedia({ asset });
  if (source === null)
    throw new Error(\`Generated Navigator branding media is not bundled: '\${mediaId}'.\`);
  return source;
}
`;
}
