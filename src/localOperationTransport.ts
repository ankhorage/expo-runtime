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

import { resolveAuthenticatedInternalHost } from './features/apiOperations/resolveAuthenticatedInternalHost';
import { resolveBearerToken } from './features/apiOperations/resolveBearerToken';
import { resolveInternalOperationRequest } from './features/apiOperations/resolveInternalOperationRequest';
import { resolveLocalHost } from './features/apiOperations/resolveLocalHost';
import { resolveLocalOperationResultAsync } from './features/apiOperations/resolveLocalOperationResultAsync';
import { serializeUploadAssetInputAsync } from './uploadAsset';

export { createAuthenticatedInternalRuntimeOperationInvalidationSource } from './features/apiOperations/createAuthenticatedInternalRuntimeOperationInvalidationSource';
export { createLocalRuntimeOperationInvalidationSource } from './features/apiOperations/createLocalRuntimeOperationInvalidationSource';
export type {
  ExpoRuntimeOperationInvalidationTarget,
  ExpoRuntimeStreamingFetch,
  ExpoRuntimeStreamingResponse,
} from './types/operationInvalidation';
export type {
  CreateRuntimeOperationInvalidationSourceOptions,
  ExpoRuntimeOperationInvalidationSource,
} from './types/operationInvalidationSource';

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

export interface CreateSameOriginInternalRuntimeOperationTransportOptions {
  readonly apis: ApiDefinitionRegistry;
  /** The origin of the page that serves the application; its browser session authorizes requests. */
  readonly origin: string | undefined;
  readonly fetch?: typeof fetch;
}

interface InternalRuntimeOperationConnection {
  readonly apis: ApiDefinitionRegistry;
  readonly bearerToken: string | undefined;
  readonly host: string | undefined;
  readonly credentials?: RequestCredentials;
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
    const bearerToken = resolveBearerToken(options.bearerToken);
    if (bearerToken === undefined) return unavailableLocalOperation();
    return executeInternalOperationAsync({ ...options, bearerToken }, input);
  };
}

/***
 * Create a fail-closed web transport for declared internal operations served by the page's own origin.
 *
 * The browser sends its cookie session and no other credential: no bearer header is added, cookies never
 * leave the origin and redirects are refused. The server keeps every authorization decision.
 */
export function createSameOriginInternalRuntimeOperationTransport(
  options: CreateSameOriginInternalRuntimeOperationTransportOptions,
): RuntimeApiOperationTransport {
  return (input) =>
    executeInternalOperationAsync(
      {
        apis: options.apis,
        bearerToken: undefined,
        credentials: 'same-origin',
        host: options.origin,
        fetch: options.fetch,
      },
      input,
    );
}

/*** Send one declared internal operation to a trusted root host, or report it unavailable. */
async function executeInternalOperationAsync(
  connection: InternalRuntimeOperationConnection,
  input: RuntimeApiOperationTransportInput,
): Promise<RuntimeCapabilityExecutionResult> {
  const host = resolveAuthenticatedInternalHost(connection.host);
  const operation = resolveDeclaredInternalOperation(connection.apis, input);
  if (host === undefined || operation === undefined) return unavailableLocalOperation();
  const serializedInput = await serializeUploadAssetInputAsync(input.input, {
    fetch: connection.fetch,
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
    const response = await (connection.fetch ?? fetch)(request.url, {
      body: request.body,
      ...(connection.credentials === undefined ? {} : { credentials: connection.credentials }),
      headers: createLocalOperationHeaders({
        bearerToken: connection.bearerToken,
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
  const bearerToken = resolveBearerToken(options.bearerToken);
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

/*** Add a development bearer credential only to a request that already passed the loopback origin gate. */
function createLocalOperationHeaders(request: LocalRuntimeOperationRequest): HeadersInit {
  return {
    ...(request.body === undefined ? {} : { 'content-type': 'application/json' }),
    ...(request.bearerToken === undefined
      ? {}
      : { authorization: `Bearer ${request.bearerToken}` }),
  };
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
