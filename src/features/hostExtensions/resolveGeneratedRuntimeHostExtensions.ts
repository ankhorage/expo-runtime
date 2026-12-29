import type { AppManifest } from '@ankhorage/contracts';

import {
  isGeneratedSourceIdentifier,
  isStaticModuleSpecifier,
} from '../../generatedSourceValidation';
import type { ExpoRuntimeGeneratedAppHostExtensions } from '../../types/generatedRuntimeHostExtensions';

/*** Validate the configured extensions against the manifest and render their generated shell fragments. */
export function resolveGeneratedRuntimeHostExtensions(
  manifest: Partial<Pick<AppManifest, 'infra'>>,
  extensions: ExpoRuntimeGeneratedAppHostExtensions,
) {
  const apiIds = [...new Set(extensions.sameOriginInternalApiIds ?? [])].sort();
  const executor = extensions.applicationCapabilityExecutor;
  assertDeclaredInternalApis(manifest, apiIds);
  assertStaticExecutorEntry(executor);
  return {
    applicationExecutor:
      executor === undefined
        ? undefined
        : 'createGeneratedApplicationCapabilityExecutor(apiCapabilityExecutor, stateAdapter)',
    applicationExecutorEnabled: executor !== undefined,
    sameOriginEnabled: apiIds.length > 0,
    imports:
      executor === undefined
        ? []
        : [
            `import { ${executor.exportName} as generatedApplicationCapabilityExecutor } from '${executor.moduleSpecifier}';`,
          ],
    source: `${apiIds.length > 0 ? createSameOriginSource(apiIds) : ''}${
      executor === undefined ? '' : APPLICATION_EXECUTOR_SOURCE
    }`,
  };
}

const APPLICATION_EXECUTOR_SOURCE = `/** Pass the application executor only the capabilities Runtime and the host do not own. */
function createGeneratedApplicationCapabilityExecutor(
  apiCapabilityExecutor: RuntimeCapabilityExecutor,
  stateAdapter: StateAdapter | undefined,
): RuntimeCapabilityExecutor {
  return (args) =>
    stateAdapter === undefined || /^(api|auth|navigator)\\./.test(args.capability)
      ? apiCapabilityExecutor(args)
      : generatedApplicationCapabilityExecutor(args, stateAdapter);
}
`;

/*** Refuse a same-origin route for anything but a declared internal API. */
function assertDeclaredInternalApis(
  manifest: Partial<Pick<AppManifest, 'infra'>>,
  apiIds: readonly string[],
): void {
  const internalApiIds = Object.entries(manifest.infra?.apis ?? {}).flatMap(([apiId, api]) =>
    api.origin === 'internal' ? [apiId] : [],
  );
  const invalid = apiIds.find((apiId) => !internalApiIds.includes(apiId));
  if (invalid !== undefined) {
    throw new Error(`Same-origin API '${invalid}' is not a declared internal API.`);
  }
}

/*** Refuse an executor entry that cannot be written as one safe static import. */
function assertStaticExecutorEntry(
  executor: ExpoRuntimeGeneratedAppHostExtensions['applicationCapabilityExecutor'],
): void {
  if (
    executor !== undefined &&
    (!isGeneratedSourceIdentifier(executor.exportName) ||
      !isStaticModuleSpecifier(executor.moduleSpecifier))
  ) {
    throw new Error(
      'The application capability executor requires an identifier exportName and a static moduleSpecifier.',
    );
  }
}

/*** Render the web-only route of the named APIs to the page's own origin. */
function createSameOriginSource(apiIds: readonly string[]): string {
  return `/** On web, send the declared same-origin APIs with the browser session; keep every other route. */
function routeSameOriginRuntimeOperations(
  fallback: RuntimeApiOperationTransport,
): RuntimeApiOperationTransport {
  const sameOriginTransport = createSameOriginInternalRuntimeOperationTransport({
    apis: manifest.infra.apis ?? {},
    origin: typeof window === 'undefined' ? undefined : window.location.origin,
  });
  const apiIds: readonly string[] = ${JSON.stringify(apiIds)};
  return (input) =>
    Platform.OS === 'web' && apiIds.includes(input.apiId)
      ? sameOriginTransport(input)
      : fallback(input);
}
`;
}
