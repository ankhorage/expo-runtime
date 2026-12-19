import type { AppManifest } from '@ankhorage/contracts';

import { resolveGeneratedAuthProvider } from './generatedAuthProvider';
import { createGeneratedRuntimeAuthCapabilityExecutorSource } from './generatedRuntimeAuthCapabilityExecutorSource';
import { createGeneratedRuntimeAuthenticatedOperationSource } from './generatedRuntimeAuthenticatedOperationSource';
import { resolveGeneratedProtectedSessionConfiguration } from './generatedRuntimeAuthSource';
import { createGeneratedRuntimeShellBindingNames } from './generatedRuntimeShellBindingNames';
import {
  createDeviceAuthenticationHostSource,
  createProtectedSessionHostSource,
} from './generatedRuntimeShellDeviceAuthenticationSource';
import { createGeneratedRuntimeShellImports } from './generatedRuntimeShellImports';
import {
  createGeneratedZoraComponentRegistrySource,
  type ExpoRuntimeGeneratedAppComponentRegistryEntry,
} from './generatedZoraComponentRegistrySource';
import { renderGeneratedSourceImports } from './renderGeneratedSourceImports';

export {
  createGeneratedRuntimeAuthSource,
  resolveGeneratedProtectedSessionConfiguration,
} from './generatedRuntimeAuthSource';

/*** Render the one standalone Runtime composition root used by generated Expo applications. */
export function createGeneratedRuntimeShellSource(
  manifest: Pick<AppManifest, 'metadata'> &
    Partial<Pick<AppManifest, 'deviceAuthentication' | 'infra' | 'localStores' | 'screens'>>,
  providers: readonly string[],
  runtimeAdapters: readonly string[],
  environment?: string,
  componentRegistryEntries?: readonly ExpoRuntimeGeneratedAppComponentRegistryEntry[],
): string {
  const authProvider = resolveGeneratedAuthProvider(manifest, environment);
  const authEnabled = authProvider !== undefined;
  const protectedSessionEnabled =
    resolveGeneratedProtectedSessionConfiguration(manifest, authProvider) !== undefined;
  const barcodeScannerEnabled = runtimeAdapters.includes('ExpoBarcodeScannerAdapter');
  const deviceAuthenticationEnabled = providers.includes('deviceAuthentication');
  const zoraRegistry = createRuntimeZoraComponentRegistrySource(
    manifest,
    componentRegistryEntries,
    createGeneratedRuntimeShellBindingNames(authEnabled, barcodeScannerEnabled),
  );
  const operationTransport = createRuntimeOperationTransportSource(authEnabled, environment);
  const authenticatedSources = authEnabled
    ? [
        createGeneratedRuntimeAuthenticatedOperationSource(authProvider),
        createGeneratedRuntimeAuthCapabilityExecutorSource(protectedSessionEnabled),
      ].join('\n')
    : '';
  const capabilityExecutor = authEnabled
    ? `composeRuntimeCapabilityExecutor({
          apiCapabilityExecutor,
          capabilityExecutor: createAuthRuntimeCapabilityExecutor(apiCapabilityExecutor),
        })`
    : 'composeRuntimeCapabilityExecutor({ apiCapabilityExecutor })';
  return renderGeneratedRuntimeShellSource({
    authenticatedSources,
    authEnabled,
    barcodeScannerEnabled,
    capabilityExecutor,
    deviceAuthenticationEnabled,
    protectedSessionEnabled,
    operationTransport,
    providers,
    zoraRegistry,
  });
}

interface GeneratedRuntimeShellSourceOptions {
  readonly authEnabled: boolean;
  readonly authenticatedSources: string;
  readonly barcodeScannerEnabled: boolean;
  readonly capabilityExecutor: string;
  readonly deviceAuthenticationEnabled: boolean;
  readonly operationTransport: string;
  readonly protectedSessionEnabled: boolean;
  readonly providers: readonly string[];
  readonly zoraRegistry: ReturnType<typeof createRuntimeZoraComponentRegistrySource>;
}

/*** Substitute the selected Runtime capability fragments into the stable generated shell template. */
function renderGeneratedRuntimeShellSource(options: GeneratedRuntimeShellSourceOptions): string {
  const {
    authenticatedSources,
    barcodeScannerEnabled,
    capabilityExecutor,
    deviceAuthenticationEnabled,
    operationTransport,
    protectedSessionEnabled,
    providers,
    zoraRegistry,
  } = options;
  return GENERATED_RUNTIME_SHELL_SOURCE.replace('__IMPORTS__', createShellImports(options))
    .replace(
      '__RUNTIME_COMPONENT_REGISTRY__',
      createRuntimeComponentRegistrySource(zoraRegistry.registry, barcodeScannerEnabled),
    )
    .replace('__OPERATION_TRANSPORT__', operationTransport)
    .replace('__AUTHENTICATED_SOURCES__', authenticatedSources)
    .replace(
      '__PROTECTED_SESSION_HOOK__',
      createProtectedSessionHostSource(protectedSessionEnabled),
    )
    .replace(
      '__PROTECTED_SESSION_HOOK_CALL__',
      protectedSessionEnabled
        ? 'const protectedSessionControls = useProtectedSessionLifecycle();'
        : '',
    )
    .replace(
      '__PROTECTED_SESSION_CONTROLS__',
      protectedSessionEnabled ? '{protectedSessionControls}' : '',
    )
    .replace('__CAPABILITY_EXECUTOR__', capabilityExecutor)
    .replace(
      '__DEVICE_AUTHENTICATION_IMPORTS__',
      createDeviceAuthenticationHostSource(deviceAuthenticationEnabled),
    )
    .replace(
      '__DEVICE_AUTHENTICATION_PROVIDER_START__',
      deviceAuthenticationEnabled
        ? '<ExpoDeviceAuthenticationProvider\n        lockedContent={renderGeneratedRuntimeLockedContent}\n        policy={manifest.deviceAuthentication}\n      >'
        : '',
    )
    .replace(
      '__DEVICE_AUTHENTICATION_PROVIDER_END__',
      deviceAuthenticationEnabled ? '</ExpoDeviceAuthenticationProvider>' : '',
    )
    .replace('__PROVIDERS__', JSON.stringify(providers));
}

/*** Render only imports referenced by the selected generated shell capabilities. */
function createShellImports(options: GeneratedRuntimeShellSourceOptions): string {
  return renderGeneratedSourceImports(
    createGeneratedRuntimeShellImports(
      options.authEnabled,
      options.barcodeScannerEnabled,
      options.deviceAuthenticationEnabled,
      options.protectedSessionEnabled,
      options.zoraRegistry.imports,
    ),
  );
}

/*** Add the one Expo adapter override only when Runtime selected its corresponding platform capability. */
function createRuntimeComponentRegistrySource(
  registry: string,
  barcodeScannerEnabled: boolean,
): string {
  return barcodeScannerEnabled
    ? `createComponentRegistry(${registry}, { BarcodeScannerView: ExpoBarcodeScannerAdapter })`
    : registry;
}

/*** Render the generated operation transport property without referencing the optional Auth binding when absent. */
function createRuntimeOperationTransportSource(
  authEnabled: boolean,
  environment: string | undefined,
): string {
  const localInternalTransportEnabled = environment === 'local';
  return authEnabled
    ? `operationTransport: createGeneratedRuntimeOperationTransport(
          createAuthenticatedRuntimeOperationTransport(runtimeAuthPort),
          ${localInternalTransportEnabled},
        ),`
    : `operationTransport: createGeneratedRuntimeOperationTransport(undefined, ${localInternalTransportEnabled}),`;
}

/*** Select the static registry shared by the Runtime shell and generated manifest screens. */
function createRuntimeZoraComponentRegistrySource(
  manifest: Pick<AppManifest, 'metadata'> & Partial<Pick<AppManifest, 'infra' | 'screens'>>,
  componentRegistryEntries: readonly ExpoRuntimeGeneratedAppComponentRegistryEntry[] | undefined,
  reservedBindingNames: ReadonlySet<string>,
) {
  return createGeneratedZoraComponentRegistrySource(
    manifest,
    componentRegistryEntries,
    reservedBindingNames,
  );
}

const GENERATED_RUNTIME_SHELL_SOURCE = `__IMPORTS__

const manifest = runtimeManifest;
const runtimeComponentRegistry = __RUNTIME_COMPONENT_REGISTRY__;
const resolveEventCapability = createExpoRuntimeEventCapabilityResolver(ZORA_COMPONENT_META);
const localRuntimeOperationTransport = createLocalRuntimeOperationTransport({
  apis: manifest.infra.apis ?? {},
  bearerToken: process.env.EXPO_PUBLIC_ANKH_LOCAL_RUNTIME_BEARER_TOKEN,
  host: process.env.EXPO_PUBLIC_ANKH_LOCAL_RUNTIME_HOST_URL,
});
__PROTECTED_SESSION_HOOK__
/** Fail closed when a generated application has no configured trusted broker. */
function createUnavailableRuntimeOperationTransport(): RuntimeApiOperationTransport {
  return () =>
    Promise.resolve({
      diagnostics: [
        {
          code: 'adapter-error',
          message: 'The API operation is unavailable.',
          severity: 'error',
        },
      ],
      ok: false,
    });
}
__AUTHENTICATED_SOURCES__
__DEVICE_AUTHENTICATION_IMPORTS__
/** Route declared internal operations to the explicit local host only for the local target; all other declared APIs require the authenticated broker. */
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
  const stateAdapter = useMemo(createRuntimeMemoryStateAdapter, []);
  const executeCapability = useGeneratedRuntimeCapabilityExecutor();
  const routeContext = useGeneratedRuntimeRouteContext();
  return { executeCapability, routeContext, stateAdapter };
}
/** Compose the declared API/Auth executor with the host navigation adapter. */
function useGeneratedRuntimeCapabilityExecutor() {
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
    [apiCapabilityExecutor, routerAdapter],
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
/** Inject the host-owned web provider configuration required by published Map nodes. */
function resolveGeneratedRuntimeNodeProps({ node, props }: RuntimeResolveNodePropsArgs): Record<string, unknown> {
  if (node.type !== 'Map') return props;
  const styleUrl = process.env.EXPO_PUBLIC_ANKH_MAP_WEB_STYLE_URL?.trim();
  const workerUrl = process.env.EXPO_PUBLIC_ANKH_MAP_WEB_WORKER_URL?.trim();
  if (styleUrl === undefined || styleUrl === '' || workerUrl === undefined || workerUrl === '') {
    return props;
  }
  return { ...props, web: { styleUrl, workerUrl } };
}
/** Apply the manifest status bar for the active route; expo-status-bar renders nothing on web. */
function GeneratedRuntimeStatusBar({ route }: { readonly route: null | string }) {
  const systemColorScheme = useColorScheme();
  const { hidden, style } = resolveExpoRuntimeStatusBar(manifest, {
    route,
    systemColorScheme,
  });
  return <StatusBar hidden={hidden} style={style} />;
}
/** Render the generated Runtime providers around the application content. */
export function GeneratedRuntimeShell({ children }: { readonly children: ReactNode }) {
  __PROTECTED_SESSION_HOOK_CALL__
  const { executeCapability, routeContext, stateAdapter } = useGeneratedRuntimeConfig();
  const runtimeConfig = useMemo(
    () => ({
      capabilityValues: { 'navigator.route': routeContext },
      componentMeta: ZORA_COMPONENT_META,
      executeCapability,
      mediaAssets: manifest.media?.assets,
      registry: runtimeComponentRegistry,
      resolveEventCapability,
      resolveNodeProps: resolveGeneratedRuntimeNodeProps,
    }),
    [executeCapability, routeContext],
  );
  return (
    <ZoraProvider mode={manifest.activeThemeMode} themeConfig={manifest.themes[manifest.activeThemeId]}>
      <GeneratedRuntimeStatusBar route={routeContext.route} />
      __PROTECTED_SESSION_CONTROLS__
      __DEVICE_AUTHENTICATION_PROVIDER_START__
      <ExpoRuntimeProviders providers={__PROVIDERS__}>
        <ManifestProvider manifest={manifest} stateAdapter={stateAdapter}>
          <RuntimeRendererConfigProvider value={runtimeConfig}>
            {children}
          </RuntimeRendererConfigProvider>
        </ManifestProvider>
      </ExpoRuntimeProviders>
      __DEVICE_AUTHENTICATION_PROVIDER_END__
    </ZoraProvider>
  );
}
`;
