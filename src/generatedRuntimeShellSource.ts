import type { AppManifest } from '@ankhorage/contracts';

import { type GeneratedAuthProvider, resolveGeneratedAuthProvider } from './generatedAuthProvider';
import { createGeneratedRuntimeAuthenticatedOperationSource } from './generatedRuntimeAuthenticatedOperationSource';
import { createGeneratedRuntimeShellBindingNames } from './generatedRuntimeShellBindingNames';
import {
  createGeneratedZoraComponentRegistrySource,
  type ExpoRuntimeGeneratedAppComponentRegistryEntry,
} from './generatedZoraComponentRegistrySource';

export { createGeneratedRuntimeAuthSource } from './generatedRuntimeAuthSource';

/*** Render the one standalone Runtime composition root used by generated Expo applications. */
export function createGeneratedRuntimeShellSource(
  manifest: Pick<AppManifest, 'metadata'> & Partial<Pick<AppManifest, 'infra' | 'screens'>>,
  providers: readonly string[],
  runtimeAdapters: readonly string[],
  environment?: string,
  componentRegistryEntries?: readonly ExpoRuntimeGeneratedAppComponentRegistryEntry[],
): string {
  const authProvider = resolveGeneratedAuthProvider(manifest, environment);
  const authEnabled = authProvider !== undefined;
  const authImports = authEnabled ? "import { runtimeAuthPort } from './runtimeAuth';\n" : '';
  const barcodeScannerEnabled = runtimeAdapters.includes('ExpoBarcodeScannerAdapter');
  const zoraRegistry = createRuntimeZoraComponentRegistrySource(
    manifest,
    componentRegistryEntries,
    createGeneratedRuntimeShellBindingNames(authEnabled, barcodeScannerEnabled),
  );
  const operationTransport = createRuntimeOperationTransportSource(authEnabled, environment);
  const authenticatedSources = authEnabled
    ? [createAuthenticatedTransportSource(authProvider), AUTH_CAPABILITY_EXECUTOR_SOURCE].join('\n')
    : '';
  const capabilityExecutor = authEnabled
    ? `composeRuntimeCapabilityExecutor({
          apiCapabilityExecutor,
          capabilityExecutor: createAuthRuntimeCapabilityExecutor(apiCapabilityExecutor),
        })`
    : 'composeRuntimeCapabilityExecutor({ apiCapabilityExecutor })';
  return GENERATED_RUNTIME_SHELL_SOURCE.replace('__AUTH_IMPORTS__', authImports)
    .replace(
      '__RUNTIME_ADAPTER_IMPORTS__',
      barcodeScannerEnabled
        ? "import { ExpoBarcodeScannerAdapter } from '@ankhorage/expo-runtime/barcode-scanner';\n\n"
        : '',
    )
    .replace(
      '__RUNTIME_COMPONENT_REGISTRY__',
      createRuntimeComponentRegistrySource(zoraRegistry.registry, barcodeScannerEnabled),
    )
    .replace(
      '__COMPONENT_REGISTRY_IMPORT__',
      barcodeScannerEnabled ? 'createComponentRegistry,\n  ' : '',
    )
    .replace('__ZORA_COMPONENT_IMPORTS__', zoraRegistry.imports)
    .replace('__OPERATION_TRANSPORT__', operationTransport)
    .replace('__AUTHENTICATED_SOURCES__', authenticatedSources)
    .replace('__CAPABILITY_EXECUTOR__', capabilityExecutor)
    .replace('__PROVIDERS__', JSON.stringify(providers));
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
    ? `operationTransport: createGeneratedRuntimeOperationTransport(createAuthenticatedRuntimeOperationTransport(runtimeAuthPort), ${localInternalTransportEnabled}),`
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

const GENERATED_RUNTIME_SHELL_SOURCE = `import {
  createExpoRuntimeEventCapabilityResolver,
  createExpoRuntimeNavigationExecutor,
  createExpoRuntimeRouterAdapter,
  parseExpoRuntimeRouteParams,
  resolveExpoRuntimeRouteContext,
  resolveExpoRuntimeStatusBar,
} from '@ankhorage/expo-runtime/capability-bridge';
__RUNTIME_ADAPTER_IMPORTS__import { createLocalRuntimeOperationTransport } from '@ankhorage/expo-runtime/local-operation-transport';
import {
  readAuthenticatedMediaResponseAsync,
  serializeUploadAssetInputAsync,
} from '@ankhorage/expo-runtime/upload-asset';
import { ExpoRuntimeProviders } from '@ankhorage/expo-runtime/providers';
import {
  __COMPONENT_REGISTRY_IMPORT__composeRuntimeCapabilityExecutor,
  createRuntimeApiCapabilityExecutor,
  createRuntimeMemoryStateAdapter,
  ManifestProvider,
  type RuntimeApiOperationTransport,
  type RuntimeCapabilityExecutor,
  RuntimeRendererConfigProvider,
} from '@ankhorage/runtime';
import { createZoraComponentRegistry } from '@ankhorage/zora/registry';
import { ZoraProvider } from '@ankhorage/zora/theme';
import { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';
__ZORA_COMPONENT_IMPORTS__
import { useGlobalSearchParams, usePathname, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { useMemo } from 'react';
import { useColorScheme } from 'react-native';

import runtimeManifest from '../ankh.manifest';
__AUTH_IMPORTS__
const manifest = runtimeManifest;
const runtimeComponentRegistry = __RUNTIME_COMPONENT_REGISTRY__;
const resolveEventCapability = createExpoRuntimeEventCapabilityResolver(ZORA_COMPONENT_META);
const localRuntimeOperationTransport = createLocalRuntimeOperationTransport({
  apis: manifest.infra.apis ?? {},
  bearerToken: process.env.EXPO_PUBLIC_ANKH_LOCAL_RUNTIME_BEARER_TOKEN,
  host: process.env.EXPO_PUBLIC_ANKH_LOCAL_RUNTIME_HOST_URL,
});
/** Fail closed when a generated application has no configured trusted broker. */
function createUnavailableRuntimeOperationTransport(): RuntimeApiOperationTransport {
  return () =>
    Promise.resolve({
      diagnostics: [
        { code: 'adapter-error', message: 'The API operation is unavailable.', severity: 'error' },
      ],
      ok: false,
    });
}
__AUTHENTICATED_SOURCES__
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
function resolveGeneratedRuntimeNodeProps({ node, props }) {
  if (node.type !== 'Map') return props;

  const styleUrl = process.env.EXPO_PUBLIC_ANKH_MAP_WEB_STYLE_URL?.trim();
  const workerUrl = process.env.EXPO_PUBLIC_ANKH_MAP_WEB_WORKER_URL?.trim();
  if (styleUrl === undefined || styleUrl === '' || workerUrl === undefined || workerUrl === '') {
    return props;
  }

  return { ...props, web: { styleUrl, workerUrl } };
}
/** Apply the manifest status bar for the active route; expo-status-bar renders nothing on web. */
function GeneratedRuntimeStatusBar({ route }: { readonly route: string | null }) {
  const systemColorScheme = useColorScheme();
  const { hidden, style } = resolveExpoRuntimeStatusBar(manifest, { route, systemColorScheme });
  return <StatusBar hidden={hidden} style={style} />;
}
/** Render the generated Runtime providers around the application content. */
export function GeneratedRuntimeShell({ children }: { readonly children: ReactNode }) {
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
    <ZoraProvider
      mode={manifest.activeThemeMode}
      themeConfig={manifest.themes[manifest.activeThemeId]}
    >
      <GeneratedRuntimeStatusBar route={routeContext.route} />
      <ExpoRuntimeProviders providers={__PROVIDERS__}>
        <ManifestProvider manifest={manifest} stateAdapter={stateAdapter}>
          <RuntimeRendererConfigProvider value={runtimeConfig}>
            {children}
          </RuntimeRendererConfigProvider>
        </ManifestProvider>
      </ExpoRuntimeProviders>
    </ZoraProvider>
  );
}
`;

/** Declarative Auth execution: only the port result's success is exposed, never the session or its tokens. */
const AUTH_CAPABILITY_EXECUTOR_SOURCE = `/** Read the identifier kind and value plus the secret a declarative auth.signIn binding supplies. */
function readSignInInput(input: unknown) {
  const record =
    typeof input === 'object' && input !== null ? (input as Record<string, unknown>) : {};
  const identifier =
    typeof record.identifier === 'object' && record.identifier !== null
      ? (record.identifier as Record<string, unknown>)
      : {};
  const { kind } = identifier;
  const value = typeof identifier.value === 'string' ? identifier.value.trim() : '';
  const password = typeof record.password === 'string' ? record.password : '';
  return (kind === 'email' || kind === 'phone' || kind === 'username') &&
    value.length > 0 &&
    password.length > 0
    ? ({ identifier: { kind, value }, password } as const)
    : undefined;
}

/** Report a failed Auth capability without disclosing provider details. */
function createAuthFailure(message: string) {
  return {
    diagnostics: [{ code: 'adapter-error', message, severity: 'error' }],
    ok: false,
  } as const;
}

/** Execute auth.signIn and auth.signOut through the configured Auth port; defer api.* and fail closed otherwise. */
function createAuthRuntimeCapabilityExecutor(
  apiCapabilityExecutor: RuntimeCapabilityExecutor,
): RuntimeCapabilityExecutor {
  return async (args) => {
    if (args.capability === 'auth.signIn') {
      const input = readSignInInput(args.input);
      if (input === undefined) return createAuthFailure('Enter your credentials to sign in.');
      const result = await runtimeAuthPort.signIn(input).catch(() => undefined);
      return result?.ok
        ? { data: { authenticated: true }, ok: true }
        : createAuthFailure('Sign-in failed.');
    }
    if (args.capability === 'auth.signOut') {
      const result = await runtimeAuthPort.signOut().catch(() => undefined);
      return result?.ok
        ? { data: { authenticated: false }, ok: true }
        : createAuthFailure('Sign-out failed.');
    }
    if (args.capability.startsWith('api.')) return apiCapabilityExecutor(args);
    return {
      diagnostics: [
        {
          code: 'missing-operation',
          message: "Capability '" + args.capability + "' has no configured executor.",
          severity: 'error',
        },
      ],
      ok: false,
    };
  };
}
`;

/*** Render the authenticated host-only transport without disclosing upstream API details to clients. */
function createAuthenticatedTransportSource(authProvider: GeneratedAuthProvider): string {
  return createGeneratedRuntimeAuthenticatedOperationSource(authProvider);
}
