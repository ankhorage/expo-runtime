import type {
  BindingValue,
  DataOperationConfig,
  DataOperationParameter,
} from '@ankhorage/contracts';

/*** Resolve a declared internal API request without allowing the supplied host origin to change. */
export function resolveInternalOperationRequest(
  options: ResolveInternalOperationRequestOptions,
): ResolvedInternalOperationRequest | undefined {
  const { basePath, endpointPath, host, input, operation } = options;
  const resolvedEndpointPath = resolvePath(endpointPath ?? '/', operation, input);
  const resolvedOperationPath = resolvePath(operation.path ?? '/', operation, input);
  const path =
    resolvedEndpointPath === undefined || resolvedOperationPath === undefined
      ? undefined
      : composePath(
          basePath,
          ...(endpointPath === undefined ? [] : [resolvedEndpointPath]),
          ...(operation.path === undefined ? [] : [resolvedOperationPath]),
        );
  const search = resolveSearch(operation.request?.parameters ?? [], input);
  if (path === undefined || search === undefined) return undefined;

  return resolveRequestAtTrustedHost(path, search, host, operation, input);
}

interface ResolveInternalOperationRequestOptions {
  readonly basePath: string;
  readonly endpointPath: string | undefined;
  readonly host: URL;
  readonly input: Readonly<Record<string, BindingValue>>;
  readonly operation: DataOperationConfig;
}

interface ResolvedInternalOperationRequest {
  readonly body: string | undefined;
  readonly url: URL;
}

/*** Construct a request URL only when standard URL parsing preserves its declared internal location. */
function resolveRequestAtTrustedHost(
  path: string,
  search: string,
  host: URL,
  operation: DataOperationConfig,
  input: Readonly<Record<string, BindingValue>>,
): ResolvedInternalOperationRequest | undefined {
  const url = new URL(path, host);
  url.search = search;
  const retainsDeclaredLocation =
    url.origin === host.origin &&
    url.pathname === path &&
    url.hash === '' &&
    url.search === (search === '' ? '' : `?${search}`);
  return retainsDeclaredLocation ? { body: createBody(operation, input), url } : undefined;
}

/*** Resolve a declared endpoint or operation path with its path bindings. */
function resolvePath(
  path: string,
  operation: DataOperationConfig,
  input: Readonly<Record<string, BindingValue>>,
): string | undefined {
  if (!isAbsoluteInternalPath(path)) return undefined;
  const resolved = [...path.matchAll(/\{([^}]+)\}|:([A-Za-z0-9_-]+)/g)].reduce<string | undefined>(
    (current, match) => {
      if (current === undefined) return undefined;
      const name = match[1] ?? match[2];
      if (name === undefined) return undefined;
      const parameter = operation.request?.parameters?.find(
        (candidate) => candidate.location === 'path' && candidate.name === name,
      );
      const value =
        parameter === undefined
          ? resolveInputValue(name, input)
          : resolveParameterValue(parameter, input);
      return value === undefined
        ? undefined
        : current
            .replaceAll(`{${name}}`, encodeURIComponent(serializeUrlValue(value)))
            .replaceAll(`:${name}`, encodeURIComponent(serializeUrlValue(value)));
    },
    path,
  );
  return resolved === undefined || /\{[^}]+\}|:[A-Za-z0-9_-]+/.test(resolved)
    ? undefined
    : resolved;
}

/*** Compose validated API, endpoint, and operation paths without changing the declared terminal slash. */
function composePath(...paths: readonly string[]): string | undefined {
  if (!paths.every(isAbsoluteInternalPath)) return undefined;
  return paths
    .map((path, index) => (index === paths.length - 1 ? path : path.replace(/\/+$/u, '')))
    .reduce((composed, path) => `${composed === '/' ? '' : composed}${path}`);
}

/*** Read one Runtime binding value by its declared operation field name. */
function resolveInputValue(
  name: string,
  input: Readonly<Record<string, BindingValue>>,
): BindingValue | undefined {
  return Object.entries(input).find(([key]) => key === name)?.[1];
}

/*** Accept a path only when it cannot select another authority or include URL query or fragment syntax. */
function isAbsoluteInternalPath(path: string): boolean {
  return path.startsWith('/') && !path.startsWith('//') && !/[\\?#]/u.test(path);
}

/*** Serialize each declared query parameter as one or more standard URL query values. */
function resolveSearch(
  parameters: readonly DataOperationParameter[],
  input: Readonly<Record<string, BindingValue>>,
): string | undefined {
  const search = parameters
    .filter((parameter) => parameter.location === 'query')
    .reduce<undefined | URLSearchParams>((current, parameter) => {
      if (current === undefined) return undefined;
      const value = resolveParameterValue(parameter, input);
      if (value === undefined) return parameter.required ? undefined : current;
      const values = Array.isArray(value) ? value : [value];
      const serialized = values.map(serializeQueryValue);
      const next = new URLSearchParams(current);
      for (const entry of serialized) {
        if (entry === undefined) return undefined;
        next.append(parameter.name, entry);
      }
      return next;
    }, new URLSearchParams());
  return search?.toString();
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

/*** Serialize the declared JSON request body while preserving the Runtime HTTP method contract. */
function createBody(
  operation: DataOperationConfig,
  input: Readonly<Record<string, BindingValue>>,
): string | undefined {
  if ((operation.method ?? 'GET') === 'GET' || operation.method === 'HEAD') return undefined;
  if (Object.hasOwn(input, 'body')) return JSON.stringify(input.body);
  const entries = (operation.request?.parameters ?? []).flatMap((parameter) => {
    if (parameter.location !== 'body') return [];
    const value = resolveParameterValue(parameter, input);
    return value === undefined ? [] : [[parameter.name, value] as const];
  });
  if (entries.length > 0) return JSON.stringify(Object.fromEntries(entries));
  return operation.request?.schema === undefined ? undefined : JSON.stringify(input);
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
