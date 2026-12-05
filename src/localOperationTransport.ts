import type {
  ApiDefinitionRegistry,
  BindingValue,
  DataOperationConfig,
  DataOperationParameter,
} from '@ankhorage/contracts';
import { isSerializableValue } from '@ankhorage/contracts';
import type {
  RuntimeApiOperationTransport,
  RuntimeApiOperationTransportInput,
  RuntimeCapabilityExecutionResult,
} from '@ankhorage/runtime';

import { readAuthenticatedMediaResponseAsync, serializeUploadAssetInputAsync } from './uploadAsset';

export interface CreateLocalRuntimeOperationTransportOptions {
  readonly apis: ApiDefinitionRegistry;
  readonly bearerToken?: string | undefined;
  readonly host: string | undefined;
  readonly fetch?: typeof fetch;
  readonly readNativeBytes?: ((uri: string) => Promise<Uint8Array | null>) | undefined;
}

interface LocalRuntimeOperationRequest {
  readonly body: string | undefined;
  readonly bearerToken: string | undefined;
  readonly method: string;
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
      return response.ok
        ? await resolveLocalOperationResultAsync(response)
        : unavailableLocalOperation();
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

  return {
    body: createOperationBody(target.operation.operation, serializedInput),
    bearerToken: target.bearerToken,
    method: target.operation.operation.method ?? 'GET',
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
): URL | undefined {
  const operationPath = target.operation.operation.path ?? target.operation.endpointPath;
  if (operationPath === undefined) return undefined;
  const resolvedOperationPath = resolveOperationPath(
    operationPath,
    target.operation.operation.request?.parameters ?? [],
    input,
  );
  const resolvedPath =
    resolvedOperationPath === undefined
      ? undefined
      : composeInternalApiPath(target.operation.basePath, resolvedOperationPath);
  const search = resolveOperationSearch(
    target.operation.operation.request?.parameters ?? [],
    input,
  );
  if (resolvedPath === undefined || search === undefined) return undefined;
  const url = new URL(resolvedPath, target.localHost);
  url.search = search;
  if (
    url.origin !== target.localHost.origin ||
    url.pathname !== resolvedPath ||
    url.hash !== '' ||
    url.search !== (search === '' ? '' : `?${search}`)
  ) {
    return undefined;
  }
  return url;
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

/*** Resolve exactly one declared internal HTTP operation from Runtime's operation identity. */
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
  if (endpoint === undefined || operation?.protocol !== 'http') return undefined;

  return { basePath: api.basePath, endpointPath: endpoint.path, operation };
}

/*** Accept only an explicit root loopback HTTP host without credentials, a path, query, or fragment. */
function resolveLocalHost(host: string | undefined): URL | undefined {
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

/*** Substitute each path template parameter while rejecting routes that URL normalization would change. */
function resolveOperationPath(
  path: string,
  parameters: readonly DataOperationParameter[],
  input: Readonly<Record<string, BindingValue>>,
): string | undefined {
  if (!isAbsoluteInternalPath(path)) return undefined;

  const resolved = extractPathParameterNames(path).reduce<string | undefined>((current, name) => {
    if (current === undefined) return undefined;
    const parameter = parameters.find(
      (candidate) => candidate.location === 'path' && candidate.name === name,
    );
    const value =
      parameter === undefined
        ? resolveInputValue(name, input)
        : resolveParameterValue(parameter, input);
    if (value === undefined) return undefined;
    return current
      .replaceAll(`{${name}}`, encodeURIComponent(serializeUrlValue(value)))
      .replaceAll(`:${name}`, encodeURIComponent(serializeUrlValue(value)));
  }, path);

  return resolved === undefined || /\{[^}]+\}|:[A-Za-z0-9_-]+/.test(resolved)
    ? undefined
    : resolved;
}

/*** Compose a declared internal API base path with an already validated operation path. */
function composeInternalApiPath(basePath: string, operationPath: string): string | undefined {
  if (!isAbsoluteInternalPath(basePath)) return undefined;
  const normalizedBasePath = basePath === '/' ? '' : basePath.replace(/\/+$/u, '');
  return `${normalizedBasePath}${operationPath}`;
}

/*** Accept a path only when it cannot select another authority or include URL query or fragment syntax. */
function isAbsoluteInternalPath(path: string): boolean {
  return path.startsWith('/') && !path.startsWith('//') && !/[\\?#]/u.test(path);
}

/*** Extract the parameter identities declared directly by one endpoint path template. */
function extractPathParameterNames(path: string): readonly string[] {
  return [...path.matchAll(/\{([^}]+)\}|:([A-Za-z0-9_-]+)/g)].flatMap((match) => {
    const name = match[1] ?? match[2];
    return name === undefined ? [] : [name];
  });
}

/*** Read one Runtime binding value by its declared operation field name. */
function resolveInputValue(
  name: string,
  input: Readonly<Record<string, BindingValue>>,
): BindingValue | undefined {
  return Object.entries(input).find(([key]) => key === name)?.[1];
}

/*** Serialize the declared JSON request body while preserving the Runtime HTTP method contract. */
function createOperationBody(
  operation: DataOperationConfig,
  input: Readonly<Record<string, BindingValue>>,
): string | undefined {
  if (operation.method === 'GET' || operation.method === 'HEAD') return undefined;
  if (Object.hasOwn(input, 'body')) return JSON.stringify(input.body);

  const entries = (operation.request?.parameters ?? []).flatMap((parameter) => {
    if (parameter.location !== 'body') return [];
    const value = resolveParameterValue(parameter, input);
    return value === undefined ? [] : [[parameter.name, value] as const];
  });
  if (entries.length > 0) return JSON.stringify(Object.fromEntries(entries));
  return operation.request?.schema === undefined ? undefined : JSON.stringify(input);
}

/*** Serialize each declared query parameter as one or more standard URL query values. */
function resolveOperationSearch(
  parameters: readonly DataOperationParameter[],
  input: Readonly<Record<string, BindingValue>>,
): string | undefined {
  const search = parameters
    .filter((parameter) => parameter.location === 'query')
    .reduce<URLSearchParams | undefined>((current, parameter) => {
      if (current === undefined) return undefined;
      const value = resolveParameterValue(parameter, input);
      if (value === undefined) return parameter.required ? undefined : current;
      return appendQueryParameter(current, parameter.name, value);
    }, new URLSearchParams());
  return search?.toString();
}

/*** Append an explicitly declared scalar or flat scalar array query parameter. */
function appendQueryParameter(
  search: URLSearchParams,
  name: string,
  value: BindingValue,
): URLSearchParams | undefined {
  const values = Array.isArray(value) ? value : [value];
  const serializedValues = values.map(serializeQueryValue);
  const next = new URLSearchParams(search);
  for (const entry of serializedValues) {
    if (entry === undefined) return undefined;
    next.append(name, entry);
  }
  return next;
}

/*** Render the scalar subset of portable binding values permitted in an HTTP query string. */
function serializeQueryValue(value: BindingValue): string | undefined {
  return typeof value === 'string'
    ? value
    : typeof value === 'number' || typeof value === 'boolean'
      ? value.toString()
      : value === null
        ? ''
        : undefined;
}

/*** Accept only serializable JSON operation results before exposing them to Runtime bindings. */
async function resolveLocalOperationResultAsync(
  response: Response,
): Promise<RuntimeCapabilityExecutionResult> {
  if (response.status === 204) return { data: null, diagnostics: [], ok: true };
  const data = await readAuthenticatedMediaResponseAsync(response);
  return isSerializableValue(data)
    ? { data, diagnostics: [], ok: true }
    : unavailableLocalOperation();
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

/*** Read an explicitly supplied parameter before falling back to its declared default. */
function resolveParameterValue(
  parameter: DataOperationParameter,
  input: Readonly<Record<string, BindingValue>>,
): BindingValue | undefined {
  return Object.hasOwn(input, parameter.name) ? input[parameter.name] : parameter.default;
}

/*** Render a portable binding value for the URL encoding used by declared path parameters. */
function serializeUrlValue(value: BindingValue): string {
  return typeof value === 'string'
    ? value
    : typeof value === 'number' || typeof value === 'boolean'
      ? value.toString()
      : value === null
        ? ''
        : JSON.stringify(value);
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
