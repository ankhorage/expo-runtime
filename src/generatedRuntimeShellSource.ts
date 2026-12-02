import type { AppManifest } from '@ankhorage/contracts';

import { type GeneratedAuthProvider, resolveGeneratedAuthProvider } from './generatedAuthProvider';

/*** Render the one standalone Runtime composition root used by generated Expo applications. */
export function createGeneratedRuntimeShellSource(
  manifest: Pick<AppManifest, 'metadata'> & Partial<Pick<AppManifest, 'infra'>>,
  providers: readonly string[],
  runtimeAdapters: readonly string[],
): string {
  const authProvider = resolveGeneratedAuthProvider(manifest);
  const authEnabled = authProvider !== undefined;
  const authImports = authEnabled ? "import { runtimeAuthPort } from './runtimeAuth';\n" : '';
  const barcodeScannerEnabled = runtimeAdapters.includes('ExpoBarcodeScannerAdapter');
  const authenticatedTransport = authEnabled
    ? 'createAuthenticatedRuntimeOperationTransport(runtimeAuthPort)'
    : 'undefined';

  return GENERATED_RUNTIME_SHELL_SOURCE.replace('__AUTH_IMPORTS__', authImports)
    .replace(
      '__RUNTIME_ADAPTER_IMPORTS__',
      barcodeScannerEnabled
        ? "import { ExpoBarcodeScannerAdapter } from '@ankhorage/expo-runtime/barcode-scanner';\n\n"
        : '',
    )
    .replace(
      '__RUNTIME_COMPONENT_REGISTRY__',
      barcodeScannerEnabled
        ? 'createComponentRegistry(createZoraComponentRegistry(), { BarcodeScannerView: ExpoBarcodeScannerAdapter })'
        : 'createZoraComponentRegistry()',
    )
    .replace(
      '__COMPONENT_REGISTRY_IMPORT__',
      barcodeScannerEnabled ? 'createComponentRegistry, ' : '',
    )
    .replace('__AUTHENTICATED_TRANSPORT__', authenticatedTransport)
    .replace(
      '__AUTH_TRANSPORT_SOURCE__',
      authProvider === undefined ? '' : createAuthenticatedTransportSource(authProvider),
    )
    .replace('__PROVIDERS__', JSON.stringify(providers));
}

const GENERATED_RUNTIME_SHELL_SOURCE = `import type { ReactNode } from 'react';
import { useMemo } from 'react';
import { useGlobalSearchParams, usePathname, useRouter } from 'expo-router';
import {
  ManifestProvider,
  RuntimeRendererConfigProvider,
  __COMPONENT_REGISTRY_IMPORT__createRuntimeApiCapabilityExecutor,
  createRuntimeMemoryStateAdapter,
  composeRuntimeCapabilityExecutor,
  type RuntimeApiOperationTransport,
} from '@ankhorage/runtime';
import {
  createExpoRuntimeEventCapabilityResolver,
  createExpoRuntimeNavigationExecutor,
  parseExpoRuntimeRouteParams,
  resolveExpoRuntimeRouteContext,
} from '@ankhorage/expo-runtime/capability-bridge';
import { createLocalRuntimeOperationTransport } from '@ankhorage/expo-runtime/local-operation-transport';
import { ExpoRuntimeProviders } from '@ankhorage/expo-runtime/providers';
import { createZoraComponentRegistry, ZoraProvider } from '@ankhorage/zora';
import { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';
__RUNTIME_ADAPTER_IMPORTS__
import runtimeManifest from '../ankh.manifest';
__AUTH_IMPORTS__
const manifest = runtimeManifest;
const runtimeComponentRegistry = __RUNTIME_COMPONENT_REGISTRY__;
const resolveEventCapability = createExpoRuntimeEventCapabilityResolver(ZORA_COMPONENT_META);
const localRuntimeOperationTransport = createLocalRuntimeOperationTransport({
  apis: manifest.infra.apis ?? {},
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

__AUTH_TRANSPORT_SOURCE__
/** Route declared internal operations to the explicit local host and external operations to an authenticated broker. */
function createGeneratedRuntimeOperationTransport(
  authenticatedTransport: RuntimeApiOperationTransport | undefined,
): RuntimeApiOperationTransport {
  return (input) =>
    manifest.infra.apis?.[input.apiId]?.origin === 'internal'
      ? localRuntimeOperationTransport(input)
      : authenticatedTransport?.(input) ?? createUnavailableRuntimeOperationTransport()(input);
}

export function GeneratedRuntimeShell({ children }: { readonly children: ReactNode }) {
  const apiCapabilityExecutor = useMemo(
    () =>
      createRuntimeApiCapabilityExecutor({
        apis: manifest.infra.apis ?? {},
        operationTransport: createGeneratedRuntimeOperationTransport(__AUTHENTICATED_TRANSPORT__),
      }),
    [],
  );
  // One application-lifetime state store per shell instance keeps embedded scopes isolated.
  const stateAdapter = useMemo(createRuntimeMemoryStateAdapter, []);
  const router = useRouter();
  const pathname = usePathname();
  const paramsKey = JSON.stringify(useGlobalSearchParams());
  const routerAdapter = useMemo(
    () => ({ navigate: (target: { pathname: string; params: Record<string, number | string> }) => router.navigate(target) }),
    [router],
  );
  // The host executor takes precedence over Runtime's API executor, so it delegates everything but navigation.
  const executeCapability = useMemo(
    () =>
      createExpoRuntimeNavigationExecutor({
        fallback: composeRuntimeCapabilityExecutor({ apiCapabilityExecutor }),
        navigator: manifest.navigator,
        router: routerAdapter,
      }),
    [apiCapabilityExecutor, routerAdapter],
  );
  const routeContext = useMemo(
    () =>
      resolveExpoRuntimeRouteContext(manifest.navigator, {
        params: parseExpoRuntimeRouteParams(paramsKey),
        pathname,
      }),
    // Keyed by the serialized params because the hook returns a fresh object per render.
    [pathname, paramsKey],
  );
  const runtimeConfig = useMemo(
    () => ({
      capabilityValues: { 'navigator.route': routeContext },
      executeCapability,
      mediaAssets: manifest.media?.assets,
      registry: runtimeComponentRegistry,
      resolveEventCapability,
    }),
    [executeCapability, routeContext],
  );

  return (
    <ZoraProvider mode={manifest.activeThemeMode} themeConfig={manifest.themes[manifest.activeThemeId]}>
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

/*** Render the authenticated host-only transport without disclosing upstream API details to clients. */
function createAuthenticatedTransportSource(authProvider: GeneratedAuthProvider): string {
  // A Worker serves the web build and the trusted broker from one origin, so Neon needs no host variable.
  const host =
    authProvider === 'neon'
      ? "process.env.EXPO_PUBLIC_ANKH_RUNTIME_HOST_URL?.trim() || (typeof window === 'undefined' ? undefined : window.location.origin)"
      : 'process.env.EXPO_PUBLIC_ANKH_RUNTIME_HOST_URL?.trim()';
  return `/** Execute only declared operation identity and binding input against the configured trusted host. */
function createAuthenticatedRuntimeOperationTransport(
  auth: Pick<typeof runtimeAuthPort, 'getSession'>,
): RuntimeApiOperationTransport {
  return async ({ apiId, endpointId, input, operationId }) => {
    const session = await auth.getSession().catch(() => undefined);
    const accessToken = session?.ok ? session.data?.accessToken?.trim() : undefined;
    const host = ${host};
    if (!accessToken || !host) return createUnavailableRuntimeOperationTransport()({ apiId, endpointId, input, operationId });

    try {
      const response = await fetch(
        new URL(
          \`/api/runtime/external/\${encodeURIComponent(apiId)}/\${encodeURIComponent(endpointId)}/\${encodeURIComponent(operationId)}\`,
          host,
        ),
        {
          body: JSON.stringify({ input }),
          headers: { authorization: \`Bearer \${accessToken}\`, 'content-type': 'application/json' },
          method: 'POST',
        },
      );
      if (!response.ok) return createUnavailableRuntimeOperationTransport()({ apiId, endpointId, input, operationId });
      return { data: await response.json(), diagnostics: [], ok: true };
    } catch {
      return createUnavailableRuntimeOperationTransport()({ apiId, endpointId, input, operationId });
    }
  };
}
`;
}

/*** Render the public Auth adapter only for the provider a manifest explicitly configures. */
export function createGeneratedRuntimeAuthSource(authProvider: GeneratedAuthProvider): string {
  return authProvider === 'neon'
    ? createNeonRuntimeAuthSource()
    : createSupabaseRuntimeAuthSource();
}

/*** Render the Supabase Auth adapter that supplies the broker bearer session. */
function createSupabaseRuntimeAuthSource(): string {
  return `import type { AuthPort } from '@ankhorage/auth';
import { createSupabaseAuthAdapter } from '@ankhorage/auth-supabase';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? '';
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? '';

export const runtimeAuthPort: Pick<AuthPort, 'getSession'> =
  url.length > 0 && anonKey.length > 0
    ? createSupabaseAuthAdapter({ anonKey, url })
    : { getSession: () => Promise.resolve({ error: { code: 'missing-auth-config', message: 'Authentication is unavailable.' }, ok: false }) };
`;
}

/*** Render the Neon Auth adapter that supplies the signed bearer session for the trusted broker. */
function createNeonRuntimeAuthSource(): string {
  return `import type { AuthPort } from '@ankhorage/auth';
import { createNeonAuthAdapter } from '@ankhorage/auth-neon';

const authUrl = process.env.EXPO_PUBLIC_NEON_AUTH_URL?.trim() ?? '';

export const runtimeAuthPort: Pick<AuthPort, 'getSession'> =
  authUrl.length > 0
    ? createNeonAuthAdapter({ authUrl })
    : { getSession: () => Promise.resolve({ error: { code: 'missing-auth-config', message: 'Authentication is unavailable.' }, ok: false }) };
`;
}
