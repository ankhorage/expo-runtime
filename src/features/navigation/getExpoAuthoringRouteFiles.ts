import type { UiNode } from '@ankhorage/contracts';

import {
  isGeneratedSourceIdentifier,
  isStaticModuleSpecifier,
} from '../../generatedSourceValidation';
import type {
  ExpoAuthoringRoute,
  ExpoAuthoringRouteConfiguration,
  ExpoAuthoringRouteFile,
  ExpoAuthoringRouteRuntime,
} from '../../types/expoAuthoringRouteDelivery';

/*** Generate Expo Router files only for canonical manifest-ready screens supplied by the host. */
export function getExpoAuthoringRouteFiles(
  configuration: ExpoAuthoringRouteConfiguration,
  runtime: ExpoAuthoringRouteRuntime,
): readonly ExpoAuthoringRouteFile[] {
  assertSafeRuntimeModules(runtime);
  return configuration.routes
    .filter((route) => route.availability === 'manifest-ready')
    .map((route) =>
      createExpoAuthoringRouteFile(route, requireCanonicalScreen(route, configuration), runtime),
    );
}

/*** Keep generated imports within explicitly supplied host composition modules. */
function assertSafeRuntimeModules(runtime: ExpoAuthoringRouteRuntime): void {
  if (
    !isStaticModuleSpecifier(runtime.manifestModuleSpecifier) ||
    !isStaticModuleSpecifier(runtime.componentRegistryModuleSpecifier) ||
    !isGeneratedSourceIdentifier(runtime.componentRegistryExportName)
  ) {
    throw new Error('Authoring route delivery requires safe explicit Runtime composition modules.');
  }
}

/*** Refuse host configuration that labels a route ready without supplying its canonical UiNode. */
function requireCanonicalScreen(
  route: ExpoAuthoringRoute,
  configuration: ExpoAuthoringRouteConfiguration,
): UiNode {
  const screen = configuration.screens[route.id];
  if (screen === undefined) {
    throw new Error(`Authoring route '${route.id}' is manifest-ready without a canonical screen.`);
  }
  return screen;
}

/*** Render one canonical UiNode through the ordinary Runtime screen renderer. */
function createExpoAuthoringRouteFile(
  route: ExpoAuthoringRoute,
  root: UiNode,
  runtime: ExpoAuthoringRouteRuntime,
): ExpoAuthoringRouteFile {
  const relativePath = getExpoRouterRelativePath(route);
  const componentName = getRouteComponentName(relativePath);
  const screenSource = JSON.stringify({ id: route.id, name: route.id, root }, null, 2);
  return {
    relativePath,
    route,
    source: [
      "import type { AppManifest, ScreenSpec } from '@ankhorage/contracts';",
      "import { RuntimeScreen } from '@ankhorage/runtime';",
      `import runtimeManifest from ${JSON.stringify(runtime.manifestModuleSpecifier)};`,
      `import { ${runtime.componentRegistryExportName} } from ${JSON.stringify(runtime.componentRegistryModuleSpecifier)};`,
      '',
      'const manifest: AppManifest = runtimeManifest;',
      `const screen: ScreenSpec = ${screenSource};`,
      '',
      `export default function ${componentName}() {`,
      `  return <RuntimeScreen manifest={manifest} registry={${runtime.componentRegistryExportName}} screen={screen} />;`,
      '}',
      '',
    ].join('\n'),
  };
}

/*** Convert the owner-published pathname to a confined Expo Router-relative TSX path. */
function getExpoRouterRelativePath(route: ExpoAuthoringRoute): string {
  const segments = route.pathname.split('/').slice(1);
  const relativeSegments = segments.map(getExpoRouterSegment);
  if (relativeSegments.length === 0) {
    throw new Error(`Authoring route '${route.id}' has an invalid pathname.`);
  }
  return `${relativeSegments.join('/')}.tsx`;
}

/*** Validate one owner-published pathname segment before translating its parameter syntax. */
function getExpoRouterSegment(segment: string): string {
  const parameterName = segment.startsWith(':') ? segment.slice(1) : undefined;
  if (parameterName !== undefined) {
    if (!isSafeRouteParameterName(parameterName)) {
      throw new Error(`Authoring route contains an invalid path parameter '${segment}'.`);
    }
    return `[${parameterName}]`;
  }
  if (!isSafeRouteIdentifier(segment)) {
    throw new Error(`Authoring route contains an unsafe path segment '${segment}'.`);
  }
  return segment;
}

/*** Accept only non-empty route identifiers that cannot escape the generated app directory. */
function isSafeRouteIdentifier(value: string): boolean {
  return /^[a-z][a-z0-9-]*$/u.test(value);
}

/*** Accept the owner-published camel-case parameter names while retaining single-segment route safety. */
function isSafeRouteParameterName(value: string): boolean {
  return /^[a-z][A-Za-z0-9]*$/u.test(value);
}

/*** Derive a stable default-export component name from the generated route filename. */
function getRouteComponentName(relativePath: string): string {
  return `${relativePath
    .replace(/\.tsx$/u, '')
    .split('/')
    .map((segment) => segment.replace(/\[|\]|-/gu, ''))
    .map((segment) => `${segment.slice(0, 1).toUpperCase()}${segment.slice(1)}`)
    .join('')}Route`;
}
