import type { AppManifest } from '@ankhorage/contracts';

import {
  createGeneratedRuntimeAuthGuardFragments,
  type GeneratedRuntimeAuthGuardFragments,
} from './createGeneratedRuntimeAuthGuardFragments';
import { createGeneratedRuntimeComponentRegistryExpression } from './createGeneratedRuntimeComponentRegistryExpression';
import {
  createGeneratedRuntimeInvalidation,
  type GeneratedRuntimeInvalidation,
} from './createGeneratedRuntimeInvalidation';
import { isGeneratedRuntimeBottomSheetRequired } from './features/bottomSheet/isGeneratedRuntimeBottomSheetRequired';
import { createGeneratedRuntimeCapabilityExecutorSource } from './features/hostExtensions/createGeneratedRuntimeCapabilityExecutorSource';
import { createGeneratedRuntimeOperationTransportSource } from './features/hostExtensions/createGeneratedRuntimeOperationTransportSource';
import { renderGeneratedRuntimeHostExtensions } from './features/hostExtensions/renderGeneratedRuntimeHostExtensions';
import { resolveGeneratedRuntimeHostExtensions } from './features/hostExtensions/resolveGeneratedRuntimeHostExtensions';
import { GENERATED_RUNTIME_STATUS_BAR_SOURCE } from './features/statusBar/constants/generatedRuntimeStatusBar';
import { resolveGeneratedAuthProvider } from './generatedAuthProvider';
import { createGeneratedRuntimeAuthenticatedOperationSource } from './generatedRuntimeAuthenticatedOperationSource';
import { resolveGeneratedProtectedSessionConfiguration } from './generatedRuntimeAuthSource';
import { createProtectedSessionHostSource } from './generatedRuntimeShellDeviceAuthenticationSource';
import { createGeneratedRuntimeShellImports } from './generatedRuntimeShellImports';
import { createGeneratedRuntimeStatePersistenceSource } from './generatedRuntimeStatePersistenceSource';
import { renderGeneratedRuntimeShellCapabilities } from './renderGeneratedRuntimeShellCapabilities';
import { renderGeneratedSourceImports } from './renderGeneratedSourceImports';
import type { ExpoRuntimeGeneratedAppHostExtensions } from './types/generatedRuntimeHostExtensions';
import type { ExpoRuntimeOperationInvalidationTarget } from './types/operationInvalidation';

export {
  createGeneratedRuntimeAuthSource,
  resolveGeneratedProtectedSessionConfiguration,
} from './generatedRuntimeAuthSource';

type GeneratedRuntimeShellManifest = Pick<AppManifest, 'metadata'> & Partial<AppManifest>;

/*** Render the one standalone Runtime composition root used by generated Expo applications. */
export function createGeneratedRuntimeShellSource(
  manifest: GeneratedRuntimeShellManifest,
  providers: readonly string[],
  runtimeAdapters: readonly string[],
  environment?: string,
  options: ExpoRuntimeGeneratedAppHostExtensions & {
    readonly operationInvalidationSubscription?: ExpoRuntimeOperationInvalidationTarget;
  } = {},
): string {
  const authProvider = resolveGeneratedAuthProvider(manifest, environment);
  const authEnabled = authProvider !== undefined;
  const protectedSessionEnabled =
    resolveGeneratedProtectedSessionConfiguration(manifest, authProvider) !== undefined;
  const deviceAuthenticationEnabled = providers.includes('deviceAuthentication');
  const statePersistenceEnabled =
    manifest.state?.persistence !== undefined && manifest.state.persistence !== false;
  const hostExtensions = resolveGeneratedRuntimeHostExtensions(manifest, options);
  const invalidation = createGeneratedRuntimeInvalidation(
    options,
    authEnabled,
    environment,
    protectedSessionEnabled,
    hostExtensions.applicationExecutor,
  );
  const authenticatedSources = authEnabled
    ? createGeneratedRuntimeAuthenticatedOperationSource(authProvider)
    : '';
  return renderGeneratedRuntimeShellSource({
    authGuard: createGeneratedRuntimeAuthGuardFragments(manifest, authEnabled, environment),
    authenticatedSources,
    authEnabled,
    barcodeScannerEnabled: runtimeAdapters.includes('ExpoBarcodeScannerAdapter'),
    bottomSheetEnabled: isGeneratedRuntimeBottomSheetRequired(manifest),
    capabilityExecutor: createGeneratedRuntimeCapabilityExecutorSource(
      authEnabled ? invalidation.authExecutor : hostExtensions.applicationExecutor,
    ),
    deviceAuthenticationEnabled,
    hostExtensions,
    invalidation,
    protectedSessionEnabled,
    statePersistenceEnabled,
    statePersistenceSource: createGeneratedRuntimeStatePersistenceSource(manifest),
    operationTransport: createGeneratedRuntimeOperationTransportSource(
      authEnabled,
      environment,
      hostExtensions.sameOriginEnabled,
    ),
    providers,
  });
}

interface GeneratedRuntimeShellSourceOptions {
  readonly authEnabled: boolean;
  readonly authenticatedSources: string;
  readonly authGuard: GeneratedRuntimeAuthGuardFragments;
  readonly barcodeScannerEnabled: boolean;
  readonly bottomSheetEnabled: boolean;
  readonly capabilityExecutor: string;
  readonly deviceAuthenticationEnabled: boolean;
  readonly hostExtensions: ReturnType<typeof resolveGeneratedRuntimeHostExtensions>;
  readonly invalidation: GeneratedRuntimeInvalidation;
  readonly operationTransport: string;
  readonly protectedSessionEnabled: boolean;
  readonly providers: readonly string[];
  readonly statePersistenceEnabled: boolean;
  readonly statePersistenceSource: string;
}

/*** Substitute the selected Runtime capability fragments into the stable generated shell template. */
function renderGeneratedRuntimeShellSource(options: GeneratedRuntimeShellSourceOptions): string {
  const { authenticatedSources, barcodeScannerEnabled, protectedSessionEnabled } = options;
  const template = renderGeneratedRuntimeHostExtensions(
    GENERATED_RUNTIME_SHELL_SOURCE,
    options.hostExtensions,
  );
  const source = template
    .replace('__IMPORTS__', () => createShellImports(options))
    .replace('__AUTH_GUARD_REVISION__', options.authGuard.hook)
    .replace('__AUTH_GUARDED_CHILDREN__', options.authGuard.children)
    .replace(
      '__RUNTIME_COMPONENT_REGISTRY__',
      createGeneratedRuntimeComponentRegistryExpression(barcodeScannerEnabled),
    )
    .replace('__OPERATION_TRANSPORT__', options.operationTransport)
    .replace('__AUTHENTICATED_SOURCES__', authenticatedSources.trimEnd())
    .replace('__INVALIDATION_SOURCE__\n', options.invalidation.source)
    .replace('__INVALIDATION_CONFIG__\n', options.invalidation.config)
    .replace(
      '__PROTECTED_SESSION_HOOK__',
      createProtectedSessionHostSource(
        protectedSessionEnabled,
        options.invalidation.mode === 'authenticated',
      ),
    )
    .replace(
      '  __PROTECTED_SESSION_HOOK_CALL__\n',
      protectedSessionEnabled
        ? '  const protectedSessionControls = useProtectedSessionLifecycle();\n'
        : '',
    )
    .replace(
      '__PROTECTED_SESSION_CONTROLS__\n',
      protectedSessionEnabled ? '          {protectedSessionControls}\n' : '',
    )
    .replace('__CAPABILITY_EXECUTOR__', options.capabilityExecutor)
    .replace('__PROVIDERS__', JSON.stringify(options.providers));
  return renderGeneratedRuntimeShellCapabilities(source, options);
}

/*** Render only imports referenced by the selected generated shell capabilities. */
function createShellImports(options: GeneratedRuntimeShellSourceOptions): string {
  return renderGeneratedSourceImports([
    ...createGeneratedRuntimeShellImports(
      options.authEnabled,
      options.barcodeScannerEnabled,
      options.deviceAuthenticationEnabled,
      options.protectedSessionEnabled,
      options.statePersistenceEnabled,
      options.invalidation.mode,
      options.hostExtensions,
    ),
    ...(options.bottomSheetEnabled
      ? ["import { GestureHandlerRootView } from 'react-native-gesture-handler';"]
      : []),
  ]);
}

const GENERATED_RUNTIME_SHELL_SOURCE = `__IMPORTS__

const manifest = runtimeManifest;
const localRuntimeOperationTransport = createLocalRuntimeOperationTransport({
  apis: manifest.infra.apis ?? {},
  bearerToken: typeof process.env.EXPO_PUBLIC_ANKH_LOCAL_RUNTIME_BEARER_TOKEN === 'string' ? process.env.EXPO_PUBLIC_ANKH_LOCAL_RUNTIME_BEARER_TOKEN : undefined,
  host: typeof process.env.EXPO_PUBLIC_ANKH_LOCAL_RUNTIME_HOST_URL === 'string' ? process.env.EXPO_PUBLIC_ANKH_LOCAL_RUNTIME_HOST_URL : undefined,
});
__PROTECTED_SESSION_HOOK__
/** Fail closed when a generated application has no configured trusted broker. */
function createUnavailableRuntimeOperationTransport(): RuntimeApiOperationTransport {
  return () => Promise.resolve({ diagnostics: [{ code: 'adapter-error', message: 'The API operation is unavailable.', severity: 'error' }], ok: false });
}
__AUTHENTICATED_SOURCES__
__STATE_PERSISTENCE_SOURCE__
__HOST_EXTENSION_SOURCES__
__INVALIDATION_SOURCE__
__DEVICE_AUTHENTICATION_IMPORTS__
/** Route declared internal operations to the explicit local host only for a local target without Auth; all other declared APIs require the authenticated broker. */
function createGeneratedRuntimeOperationTransport(
  authenticatedTransport: RuntimeApiOperationTransport | undefined,
  localInternalTransportEnabled: boolean,
): RuntimeApiOperationTransport {
  return (input) =>
    localInternalTransportEnabled && manifest.infra.apis?.[input.apiId]?.origin === 'internal'
      ? localRuntimeOperationTransport(input)
      : (authenticatedTransport?.(input) ?? createUnavailableRuntimeOperationTransport()(input));
}
/** Compose generated transport, navigation, and route context once for each shell instance. */
function useGeneratedRuntimeConfig() {
__STATE_CONFIG_DECLARATION__
  const executeCapability = useGeneratedRuntimeCapabilityExecutor(__EXECUTOR_STATE_ARGUMENT__);
  const routeContext = useGeneratedRuntimeRouteContext();
  return { __STATE_CONFIG_RETURN__ };
}
/** Compose the declared API/Auth executor with the host navigation adapter. */
function useGeneratedRuntimeCapabilityExecutor(__EXECUTOR_STATE_PARAMETER__) {
  const apiCapabilityExecutor = useMemo(
    () =>
      createRuntimeApiCapabilityExecutor({
        apis: manifest.infra.apis ?? {},
        __OPERATION_TRANSPORT__
      }),
    [],
  );
  const router = useRouter();
  const routerAdapter = useMemo(() => createExpoRuntimeRouterAdapter(router), [router]);
  // The host executor takes precedence over Runtime's API executor, so it delegates everything but navigation.
  return useMemo(
    () =>
      createExpoRuntimeNavigationExecutor({
        fallback: __CAPABILITY_EXECUTOR__,
        navigator: manifest.navigator,
        router: routerAdapter,
      }),
    [apiCapabilityExecutor, routerAdapter__EXECUTOR_STATE_DEPENDENCY__],
  );
}
/** Resolve the current declared route from Expo Router's pathname and search parameters. */
function useGeneratedRuntimeRouteContext() {
  const pathname = usePathname();
  const paramsKey = JSON.stringify(useGlobalSearchParams());
  const routeContext = useMemo(
    () =>
      resolveExpoRuntimeRouteContext(manifest.navigator, {
        params: parseExpoRuntimeRouteParams(paramsKey),
        pathname,
      }),
    // Keyed by the serialized params because the hook returns a fresh object per render.
    [pathname, paramsKey],
  );
  return routeContext;
}
${GENERATED_RUNTIME_STATUS_BAR_SOURCE}
/** Inject host-owned native artwork and web provider configuration required by published Map nodes. */
function resolveGeneratedRuntimeNodeProps(
  nativeMarkerImages: Record<string, unknown> | undefined,
  {
  node,
  props,
}: RuntimeResolveNodePropsArgs,
): Record<string, unknown> {
  if (node.type !== 'Map') return props;
  const styleUrl = typeof process.env.EXPO_PUBLIC_ANKH_MAP_WEB_STYLE_URL === 'string' ? process.env.EXPO_PUBLIC_ANKH_MAP_WEB_STYLE_URL.trim() : undefined;
  const workerUrl = typeof process.env.EXPO_PUBLIC_ANKH_MAP_WEB_WORKER_URL === 'string' ? process.env.EXPO_PUBLIC_ANKH_MAP_WEB_WORKER_URL.trim() : undefined;
  return {
    ...props,
    ...(nativeMarkerImages === undefined ? {} : { native: { markerImages: nativeMarkerImages } }),
    ...(styleUrl === undefined || styleUrl === '' || workerUrl === undefined || workerUrl === ''
      ? {}
      : { web: { styleUrl, workerUrl } }),
  };
}
/** Compose the Runtime contexts around the ZORA overlay host so overlay content inherits them. */
export function GeneratedRuntimeShell({ children }: { readonly children: ReactNode }) {
  __AUTH_GUARD_REVISION__
  __PROTECTED_SESSION_HOOK_CALL__
  const { executeCapability, routeContext, stateAdapter__STATE_STATUS_DESTRUCTURE__ } = useGeneratedRuntimeConfig();
  const nativeMarkerImages = useGeneratedRuntimeMapMarkerImages();
  const runtimeConfig = useMemo(
    () => ({
      capabilityValues: { 'navigator.route': routeContext },
      componentMeta: ZORA_COMPONENT_META,
      executeCapability,
      mediaAssets: manifest.media?.assets,
__INVALIDATION_CONFIG__
      registry: __RUNTIME_COMPONENT_REGISTRY__,
      resolveEventCapability: createExpoRuntimeEventCapabilityResolver(ZORA_COMPONENT_META),
      resolveNodeProps: resolveGeneratedRuntimeNodeProps.bind(undefined, nativeMarkerImages),
    }),
    [executeCapability, nativeMarkerImages, routeContext],
  );
  return (
__STATE_DEPENDENT_CONTENT_START__
    <ManifestProvider manifest={manifest} stateAdapter={stateAdapter}>
      <RuntimeRendererConfigProvider value={runtimeConfig}>
__BINDING_CONTEXT_START__
        <ZoraProvider
          initialMode={manifest.activeThemeMode}
          themeConfig={manifest.themes[manifest.activeThemeId]}
        >
          <GeneratedRuntimeStatusBar route={routeContext.route} />
__PROTECTED_SESSION_CONTROLS__
__DEVICE_AUTHENTICATION_PROVIDER_START__
          <ExpoRuntimeProviders providers={__PROVIDERS__}>
            <Fragment key={guardRevision}>
              __AUTH_GUARDED_CHILDREN__
            </Fragment>
          </ExpoRuntimeProviders>
__DEVICE_AUTHENTICATION_PROVIDER_END__
        </ZoraProvider>
__BINDING_CONTEXT_END__
      </RuntimeRendererConfigProvider>
    </ManifestProvider>
__STATE_DEPENDENT_CONTENT_END__
  );
}
`;
