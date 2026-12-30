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
  const bindingContext = extensions.applicationBindingContext;
  assertDeclaredInternalApis(manifest, apiIds);
  assertStaticExecutorEntry(executor);
  assertStaticBindingContextEntry(bindingContext);
  return {
    applicationExecutor:
      executor === undefined
        ? undefined
        : 'createGeneratedApplicationCapabilityExecutor(apiCapabilityExecutor, stateAdapter)',
    applicationExecutorEnabled: executor !== undefined,
    bindingContextEnabled: bindingContext !== undefined,
    sameOriginEnabled: apiIds.length > 0,
    imports: [
      ...(executor === undefined
        ? []
        : [
            `import { ${executor.exportName} as generatedApplicationCapabilityExecutor } from '${executor.moduleSpecifier}';`,
          ]),
      ...(bindingContext === undefined
        ? []
        : [
            `import { ${bindingContext.exportName} as generatedApplicationBindingContext } from '${bindingContext.moduleSpecifier}';`,
          ]),
    ],
    source: `${apiIds.length > 0 ? createSameOriginSource(apiIds) : ''}${
      executor === undefined ? '' : APPLICATION_EXECUTOR_SOURCE
    }${bindingContext === undefined ? '' : createBindingContextSource(bindingContext.statePaths)}`,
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

/*** Refuse a binding context that cannot be imported statically or could never update. */
function assertStaticBindingContextEntry(
  entry: ExpoRuntimeGeneratedAppHostExtensions['applicationBindingContext'],
): void {
  if (
    entry !== undefined &&
    (!isGeneratedSourceIdentifier(entry.exportName) ||
      !isStaticModuleSpecifier(entry.moduleSpecifier) ||
      entry.statePaths.length === 0 ||
      entry.statePaths.some((path) => path.split('.').some((segment) => segment.trim() === '')))
  ) {
    throw new Error(
      'The application binding context requires an identifier exportName, a static moduleSpecifier and non-empty statePaths.',
    );
  }
}

/*** Render the provider that resolves the binding context again when a declared state path changes. */
function createBindingContextSource(statePaths: readonly string[]): string {
  return `/** Supply the application-owned binding context through the Runtime renderer configuration. */
function GeneratedApplicationBindingContext({
  children,
  stateAdapter,
}: {
  readonly children: ReactNode;
  readonly stateAdapter: StateAdapter | undefined;
}) {
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (stateAdapter === undefined) return;
    const notify = () => setRevision((current) => current + 1);
    const statePaths: readonly string[] = ${JSON.stringify([...new Set(statePaths)].sort())};
    const subscriptions = statePaths.map((path) => stateAdapter.subscribe(path, notify));
    // Child effects run first, so resolve again for state they wrote before this subscription.
    notify();
    return () => {
      for (const subscription of subscriptions) {
        if (subscription.ok) void subscription.data.unsubscribe();
      }
    };
  }, [stateAdapter]);
  const value = useMemo(
    () => ({
      bindingContext:
        stateAdapter === undefined ? undefined : generatedApplicationBindingContext(stateAdapter),
    }),
    [revision, stateAdapter],
  );
  return <RuntimeRendererConfigProvider value={value}>{children}</RuntimeRendererConfigProvider>;
}
`;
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
