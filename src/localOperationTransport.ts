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

export interface CreateLocalRuntimeOperationTransportOptions {
  readonly apis: ApiDefinitionRegistry;
  readonly host: string | undefined;
  readonly fetch?: typeof fetch;
}

interface LocalRuntimeOperationRequest {
  readonly body: string | undefined;
  readonly method: string;
  readonly url: URL;
}

interface DeclaredInternalOperation {
  readonly endpointPath: string | undefined;
  readonly operation: DataOperationConfig;
}

/***
 * Create a fail-closed transport for declared internal REST operations at one application-owned loopback host.
 *
 * Configure generated Expo applications with `EXPO_PUBLIC_ANKH_LOCAL_RUNTIME_HOST_URL=http://127.0.0.1:3333`.
 */
export function createLocalRuntimeOperationTransport(
  options: CreateLocalRuntimeOperationTransportOptions,
): RuntimeApiOperationTransport {
  return async (input) => {
    const request = resolveLocalRuntimeOperationRequest(options.apis, options.host, input);
    if (request === undefined) return unavailableLocalOperation();

    try {
      const response = await (options.fetch ?? fetch)(request.url, {
        ...(request.body === undefined
          ? {}
          : { body: request.body, headers: { 'content-type': 'application/json' } }),
        method: request.method,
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
function resolveLocalRuntimeOperationRequest(
  apis: ApiDefinitionRegistry,
  host: string | undefined,
  input: RuntimeApiOperationTransportInput,
): LocalRuntimeOperationRequest | undefined {
  const localHost = resolveLocalHost(host);
  const target = resolveDeclaredInternalOperation(apis, input);
  if (localHost === undefined || target === undefined) return undefined;

  const path = target.operation.path ?? target.endpointPath;
  if (path === undefined) return undefined;
  const resolvedPath = resolveOperationPath(
    path,
    target.operation.request?.parameters ?? [],
    input.input,
  );
  if (resolvedPath === undefined) return undefined;
  const url = new URL(resolvedPath, localHost);
  if (url.origin !== localHost.origin) return undefined;

  return {
    body: createOperationBody(target.operation, input.input),
    method: target.operation.method ?? 'GET',
    url,
  };
}

/*** Resolve exactly one declared internal HTTP operation from Runtime's operation identity. */
function resolveDeclaredInternalOperation(
  apis: ApiDefinitionRegistry,
  input: RuntimeApiOperationTransportInput,
): DeclaredInternalOperation | undefined {
  const api = apis[input.apiId];
  if (api?.origin !== 'internal') return undefined;
  const endpoint = api.endpoints[input.endpointId];
  const operation = endpoint?.operations[input.operationId];
  if (endpoint === undefined || operation?.protocol !== 'http') return undefined;

  return { endpointPath: endpoint.path, operation };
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

/*** Substitute each declared path parameter while rejecting undeclared or unresolved URL templates. */
function resolveOperationPath(
  path: string,
  parameters: readonly DataOperationParameter[],
  input: Readonly<Record<string, BindingValue>>,
): string | undefined {
  if (!path.startsWith('/') || path.startsWith('//')) return undefined;

  const resolved = parameters
    .filter((parameter) => parameter.location === 'path')
    .reduce<string | undefined>((current, parameter) => {
      if (current === undefined) return undefined;
      const value = resolveParameterValue(parameter, input);
      if (value === undefined) return undefined;
      return current
        .replaceAll(`{${parameter.name}}`, encodeURIComponent(serializeUrlValue(value)))
        .replaceAll(`:${parameter.name}`, encodeURIComponent(serializeUrlValue(value)));
    }, path);

  return resolved === undefined || /\{[^}]+\}|:[A-Za-z0-9_-]+/.test(resolved)
    ? undefined
    : resolved;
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
  return entries.length === 0 ? undefined : JSON.stringify(Object.fromEntries(entries));
}

/*** Accept only serializable JSON operation results before exposing them to Runtime bindings. */
async function resolveLocalOperationResultAsync(
  response: Response,
): Promise<RuntimeCapabilityExecutionResult> {
  const data = await response.json().then((value: unknown) => value);
  return isSerializableValue(data)
    ? { data, diagnostics: [], ok: true }
    : unavailableLocalOperation();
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
