import type {
  ApiDefinitionRegistry,
  BindingValue,
  DataOperationConfig,
} from '@ankhorage/contracts';
import type {
  RuntimeApiOperationTransport,
  RuntimeApiOperationTransportInput,
  RuntimeCapabilityExecutionResult,
} from '@ankhorage/runtime';

import { resolveInternalOperationRequest } from './features/apiOperations/resolveInternalOperationRequest';
import { resolveLocalOperationResultAsync } from './features/apiOperations/resolveLocalOperationResultAsync';
import { serializeUploadAssetInputAsync } from './uploadAsset';

export interface CreateLocalRuntimeOperationTransportOptions {
  readonly apis: ApiDefinitionRegistry;
  readonly host: string | undefined;
  readonly bearerToken?: string | undefined;
  readonly fetch?: typeof fetch;
  readonly readNativeBytes?: ((uri: string) => Promise<null | Uint8Array>) | undefined;
}

export interface CreateAuthenticatedInternalRuntimeOperationTransportOptions {
  readonly apis: ApiDefinitionRegistry;
  readonly bearerToken: string | undefined;
  readonly host: string | undefined;
  readonly fetch?: typeof fetch;
}

interface LocalRuntimeOperationRequest {
  readonly bearerToken: string | undefined;
  readonly body: string | undefined;
  readonly method: string;
  readonly operation: DataOperationConfig;
  readonly url: URL;
}

interface DeclaredInternalOperation {
  readonly basePath: string;
  readonly endpointPath: string | undefined;
  readonly operation: DataOperationConfig;
}

interface LocalRuntimeOperationTarget {
  readonly bearerToken: string | undefined;
  readonly localHost: URL;
  readonly operation: DeclaredInternalOperation;
}

/***
 * Create a fail-closed transport for declared internal REST operations at one application-owned loopback host.
 *
 * Configure generated Expo applications with `EXPO_PUBLIC_ANKH_LOCAL_RUNTIME_HOST_URL=http://127.0.0.1:3333` and,
 * when the local host requires it, an explicit `EXPO_PUBLIC_ANKH_LOCAL_RUNTIME_BEARER_TOKEN` development credential.
 */
export function createLocalRuntimeOperationTransport(
  options: CreateLocalRuntimeOperationTransportOptions,
): RuntimeApiOperationTransport {
  return async (input) => {
    const request = await resolveLocalRuntimeOperationRequestAsync(options, input);
    if (request === undefined) return unavailableLocalOperation();

    try {
      const response = await (options.fetch ?? fetch)(request.url, {
        body: request.body,
        headers: createLocalOperationHeaders(request),
        method: request.method,
        redirect: 'error',
      });
      return await resolveLocalOperationResultAsync(
        request.operation,
        response,
        unavailableLocalOperation(),
      );
    } catch {
      return unavailableLocalOperation();
    }
  };
}

/*** Create a fail-closed transport for declared internal operations at one configured authenticated host. */
export function createAuthenticatedInternalRuntimeOperationTransport(
  options: CreateAuthenticatedInternalRuntimeOperationTransportOptions,
): RuntimeApiOperationTransport {
  return async (input) => {
    const host = resolveAuthenticatedInternalHost(options.host);
    const operation = resolveDeclaredInternalOperation(options.apis, input);
    const bearerToken = resolveDevelopmentBearerToken(options.bearerToken);
    if (host === undefined || operation === undefined || bearerToken === undefined) {
      return unavailableLocalOperation();
    }
    const serializedInput = await serializeUploadAssetInputAsync(input.input, {
      fetch: options.fetch,
    });
    if (serializedInput === undefined) return unavailableLocalOperation();
    const request = resolveInternalOperationRequest({
      basePath: operation.basePath,
      endpointPath: operation.endpointPath,
      host,
      input: serializedInput,
      operation: operation.operation,
    });
    if (request === undefined) return unavailableLocalOperation();
    try {
      const response = await (options.fetch ?? fetch)(request.url, {
        body: request.body,
        headers: createLocalOperationHeaders({
          bearerToken,
          body: request.body,
          method: operation.operation.method ?? 'GET',
          operation: operation.operation,
          url: request.url,
        }),
        method: operation.operation.method ?? 'GET',
        redirect: 'error',
      });
      return await resolveLocalOperationResultAsync(
        operation.operation,
        response,
        unavailableLocalOperation(),
      );
    } catch {
      return unavailableLocalOperation();
    }
  };
}

/*** Resolve a request only when the manifest identity, local host, and operation contract are all valid. */
async function resolveLocalRuntimeOperationRequestAsync(
  options: CreateLocalRuntimeOperationTransportOptions,
  input: RuntimeApiOperationTransportInput,
): Promise<LocalRuntimeOperationRequest | undefined> {
  const target = resolveLocalRuntimeOperationTarget(options, input);
  if (target === undefined) return undefined;

  const url = resolveLocalRuntimeOperationUrl(target, input.input);
  if (url === undefined) return undefined;

  const serializedInput = hasLocalUploadAsset(input.input)
    ? await serializeUploadAssetInputAsync(input.input, {
        fetch: options.fetch,
        readNativeBytes: options.readNativeBytes,
      })
    : input.input;
  if (serializedInput === undefined) return undefined;

  const body = resolveInternalOperationRequest({
    basePath: target.operation.basePath,
    endpointPath: target.operation.endpointPath,
    host: target.localHost,
    input: serializedInput,
    operation: target.operation.operation,
  })?.body;

  return {
    body,
    bearerToken: target.bearerToken,
    method: target.operation.operation.method ?? 'GET',
    operation: target.operation.operation,
    url,
  };
}

/*** Defer only inputs that can contain local bytes; all other declared operations retain synchronous request setup. */
function hasLocalUploadAsset(value: unknown): boolean {
  if (Array.isArray(value)) return value.some(hasLocalUploadAsset);
  if (typeof value !== 'object' || value === null) return false;
  if ('kind' in value && value.kind === 'local') return true;
  return Object.values(value).some(hasLocalUploadAsset);
}

/*** Resolve the final loopback URL only when declared paths and query values preserve the trusted origin. */
function resolveLocalRuntimeOperationUrl(
  target: LocalRuntimeOperationTarget,
  input: Readonly<Record<string, BindingValue>>,
): undefined | URL {
  const { endpointPath, operation } = target.operation;
  return resolveInternalOperationRequest({
    basePath: target.operation.basePath,
    endpointPath,
    host: target.localHost,
    input,
    operation,
  })?.url;
}

/*** Resolve all trust-boundary values before a local operation can construct a request. */
function resolveLocalRuntimeOperationTarget(
  options: CreateLocalRuntimeOperationTransportOptions,
  input: RuntimeApiOperationTransportInput,
): LocalRuntimeOperationTarget | undefined {
  const localHost = resolveLocalHost(options.host);
  const operation = resolveDeclaredInternalOperation(options.apis, input);
  const bearerToken = resolveDevelopmentBearerToken(options.bearerToken);
  if (
    localHost === undefined ||
    operation === undefined ||
    (options.bearerToken !== undefined && bearerToken === undefined)
  ) {
    return undefined;
  }
  return { bearerToken, localHost, operation };
}

/*** Resolve exactly one declared internal HTTP or database operation from Runtime's operation identity. */
function resolveDeclaredInternalOperation(
  apis: ApiDefinitionRegistry,
  input: RuntimeApiOperationTransportInput,
): DeclaredInternalOperation | undefined {
  const api = apis[input.apiId];
  if (api?.origin !== 'internal') return undefined;
  const endpoint = Object.values(api.endpoints).find(
    (candidate) => candidate.id === input.endpointId,
  );
  const operation = endpoint?.operations[input.operationId];
  if (
    endpoint === undefined ||
    (operation?.protocol !== 'database' && operation?.protocol !== 'http')
  ) {
    return undefined;
  }

  return { basePath: api.basePath, endpointPath: endpoint.path, operation };
}

/*** Accept only an explicit root loopback HTTP host without credentials, a path, query, or fragment. */
function resolveLocalHost(host: string | undefined): undefined | URL {
  try {
    const url = new URL(host ?? '');
    return url.protocol === 'http:' &&
      url.hostname === '127.0.0.1' &&
      url.pathname === '/' &&
      url.search === '' &&
      url.hash === '' &&
      url.username === '' &&
      url.password === ''
      ? url
      : undefined;
  } catch {
    return undefined;
  }
}

/*** Accept only a credential-free root HTTP(S) URL as the configured authenticated operation host. */
function resolveAuthenticatedInternalHost(host: string | undefined): undefined | URL {
  try {
    const url = new URL(host ?? '');
    return (url.protocol === 'http:' || url.protocol === 'https:') &&
      url.pathname === '/' &&
      url.search === '' &&
      url.hash === '' &&
      url.username === '' &&
      url.password === ''
      ? url
      : undefined;
  } catch {
    return undefined;
  }
}

/*** Add a development bearer credential only to a request that already passed the loopback origin gate. */
function createLocalOperationHeaders(request: LocalRuntimeOperationRequest): HeadersInit {
  return {
    ...(request.body === undefined ? {} : { 'content-type': 'application/json' }),
    ...(request.bearerToken === undefined
      ? {}
      : { authorization: `Bearer ${request.bearerToken}` }),
  };
}

/*** Accept one explicit whitespace-free development bearer token or no local credential. */
function resolveDevelopmentBearerToken(token: string | undefined): string | undefined {
  return token === undefined || (/^\S+$/u.test(token) && token.length > 0) ? token : undefined;
}

/*** Return the safe Runtime diagnostic used whenever local operation execution is unavailable. */
function unavailableLocalOperation(): RuntimeCapabilityExecutionResult {
  return {
    diagnostics: [
      { code: 'adapter-error', message: 'The API operation is unavailable.', severity: 'error' },
    ],
    ok: false,
  };
}
