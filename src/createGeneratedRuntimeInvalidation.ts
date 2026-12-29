import type { ExpoRuntimeOperationInvalidationTarget } from './types/operationInvalidation';

export interface GeneratedRuntimeInvalidation {
  readonly authExecutor: string;
  /*** The renderer configuration property that injects the source. */
  readonly config: string;
  readonly mode: 'authenticated' | 'local' | undefined;
  /*** The module-level invalidation source declarations. */
  readonly source: string;
}

/*** Compose the published Auth executor with the selected generated Auth port. */
function createAuthExecutorSource(protectedSessionEnabled: boolean): string {
  return `notifyGuardsAfterAuth(createExpoRuntimeAuthCapabilityExecutor({ authPort: runtimeAuthPort, fallback: apiCapabilityExecutor${protectedSessionEnabled ? ', clearProtectedSessionAsync' : ''} }))`;
}

/***
 * Render the shell fragments for one host-supplied subscription target. Routing follows the
 * operation transport: the local host for `local`, otherwise the Auth session.
 */
export function createGeneratedRuntimeInvalidation(
  options: { readonly operationInvalidationSubscription?: ExpoRuntimeOperationInvalidationTarget },
  authEnabled: boolean,
  environment: string | undefined,
  protectedSessionEnabled = false,
): GeneratedRuntimeInvalidation {
  const authExecutor = createAuthExecutorSource(protectedSessionEnabled);
  const target = options.operationInvalidationSubscription;
  const mode = resolveMode(target, authEnabled, environment);
  if (target === undefined || mode === undefined) {
    return {
      mode: undefined,
      source: authEnabled ? AUTH_GUARD_NOTIFICATION_SOURCE : '',
      config: '',
      authExecutor,
    };
  }
  const targetSource = JSON.stringify({ apiId: target.apiId, operationId: target.operationId });
  return {
    mode,
    source: `${authEnabled ? AUTH_GUARD_NOTIFICATION_SOURCE : ''}${
      mode === 'local'
        ? createLocalSource(targetSource)
        : createAuthenticatedSource(targetSource, environment === 'local')
    }`,
    config: '      operationInvalidationSource: runtimeOperationInvalidationSource,\n',
    authExecutor:
      mode === 'local' ? authExecutor : `restartInvalidationsAfterAuth(${authExecutor})`,
  };
}

const AUTH_GUARD_NOTIFICATION_SOURCE = `/** Recheck guarded routes after every declarative Auth transition. */
function notifyGuardsAfterAuth(executor: RuntimeCapabilityExecutor): RuntimeCapabilityExecutor {
  return async (args) => {
    const result = await executor(args);
    if (args.capability === 'auth.signIn' || args.capability === 'auth.signUp' || args.capability === 'auth.signOut')
      notifyRuntimeAuthSessionChanged();
    return result;
  };
}
`;

/*** Select a route only when the shell can reach the internal API. */
function resolveMode(
  target: ExpoRuntimeOperationInvalidationTarget | undefined,
  authEnabled: boolean,
  environment: string | undefined,
): GeneratedRuntimeInvalidation['mode'] {
  if (target === undefined) return undefined;
  if (environment === 'local' && !authEnabled) return 'local';
  return authEnabled ? 'authenticated' : undefined;
}

/*** Render the loopback development subscription. */
function createLocalSource(target: string): string {
  return `const runtimeOperationInvalidationSource = createLocalRuntimeOperationInvalidationSource({
  apis: manifest.infra.apis ?? {},
  bearerToken: process.env.EXPO_PUBLIC_ANKH_LOCAL_RUNTIME_BEARER_TOKEN,
  fetch: streamingFetch,
  host: process.env.EXPO_PUBLIC_ANKH_LOCAL_RUNTIME_HOST_URL,
  target: ${target},
});
`;
}

/*** Render the session-authenticated subscription and its declarative Auth restart. */
function createAuthenticatedSource(target: string, local: boolean): string {
  return `const runtimeOperationInvalidationSource = createAuthenticatedInternalRuntimeOperationInvalidationSource({
  apis: manifest.infra.apis ?? {},
  fetch: streamingFetch,
  host: ${local ? 'process.env.EXPO_PUBLIC_ANKH_LOCAL_RUNTIME_HOST_URL' : 'resolveAuthenticatedRuntimeOperationHost()'},
  readBearerTokenAsync: async () => {
    const session = await runtimeAuthPort.getSession();
    return session.ok ? session.data?.accessToken.trim() : undefined;
  },
  target: ${target},
});
/** Reopen the invalidation stream with the session that a declarative Auth action left behind. */
function restartInvalidationsAfterAuth(executor: RuntimeCapabilityExecutor): RuntimeCapabilityExecutor {
  return async (args) => {
    const result = await executor(args);
    if (args.capability.startsWith('auth.')) runtimeOperationInvalidationSource.restart();
    return result;
  };
}
`;
}
