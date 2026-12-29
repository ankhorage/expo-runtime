import type { GeneratedAuthProvider } from './generatedAuthProvider';
import { createGeneratedRuntimeAuthenticatedHostSource } from './generatedRuntimeAuthenticatedHostSource';

/*** Render the authenticated operation transport with local asset serialization and token-free media response handling. */
export function createGeneratedRuntimeAuthenticatedOperationSource(
  authProvider: GeneratedAuthProvider,
  localInternalTransportEnabled = false,
): string {
  return `${createGeneratedRuntimeAuthenticatedHostSource(authProvider)}\n${AUTHENTICATED_OPERATION_TRANSPORT_SOURCE.replaceAll('__LOCAL_INTERNAL_TRANSPORT_ENABLED__', String(localInternalTransportEnabled))}`;
}

const AUTHENTICATED_OPERATION_TRANSPORT_SOURCE = `/** Execute declared internal operations at the configured trusted host and preserve the external broker. */
function createAuthenticatedRuntimeOperationTransport(
  auth: Pick<typeof runtimeAuthPort, 'getSession'>,
): RuntimeApiOperationTransport {
  return async (request) => {
    const session = await auth.getSession().catch(() => undefined);
    const accessToken = session?.ok ? session.data?.accessToken.trim() : undefined;
    const host = __LOCAL_INTERNAL_TRANSPORT_ENABLED__ && manifest.infra.apis?.[request.apiId]?.origin === 'internal'
      ? process.env.EXPO_PUBLIC_ANKH_LOCAL_RUNTIME_HOST_URL
      : resolveAuthenticatedRuntimeOperationHost();
    if (!accessToken || !host) return createUnavailableRuntimeOperationTransport()(request);
    try {
      return await sendAuthenticatedRuntimeOperationAsync(request, accessToken, host);
    } catch {
      return createUnavailableRuntimeOperationTransport()(request);
    }
  };
}

/** Send one declared operation to the trusted host and fall back to the unavailable result on any failure. */
async function sendAuthenticatedRuntimeOperationAsync(
  request: Parameters<RuntimeApiOperationTransport>[0],
  token: string,
  host: string,
): Promise<Awaited<ReturnType<RuntimeApiOperationTransport>>> {
  if (manifest.infra.apis?.[request.apiId]?.origin === 'internal') {
    return (__LOCAL_INTERNAL_TRANSPORT_ENABLED__ ? createLocalRuntimeOperationTransport : createAuthenticatedInternalRuntimeOperationTransport)({
      apis: manifest.infra.apis ?? {},
      bearerToken: token,
      fetch,
      host,
    })(request);
  }
  return sendExternalRuntimeOperationAsync(request, token, host);
}

/** Keep the external API broker request unchanged. */
async function sendExternalRuntimeOperationAsync(
  request: Parameters<RuntimeApiOperationTransport>[0],
  token: string,
  host: string,
): Promise<Awaited<ReturnType<RuntimeApiOperationTransport>>> {
  const { apiId, endpointId, input, operationId } = request;
  const serializedInput = await serializeUploadAssetInputAsync(input);
  if (serializedInput === undefined) return createUnavailableRuntimeOperationTransport()(request);
  const response = await fetch(
    new URL(
      \`/api/runtime/external/\${encodeURIComponent(apiId)}/\${encodeURIComponent(endpointId)}/\${encodeURIComponent(operationId)}\`,
      host,
    ),
    {
      body: JSON.stringify({ input: serializedInput }),
      headers: {
        authorization: \`Bearer \${token}\`,
        'content-type': 'application/json',
      },
      method: 'POST',
    },
  );
  if (!response.ok) return (await readDeclaredHostFailureAsync(request, response)) ?? createUnavailableRuntimeOperationTransport()(request);
  const data = await readAuthenticatedMediaResponseAsync(response);
  return isSerializableValue(data) ? { data, diagnostics: [], ok: true } : createUnavailableRuntimeOperationTransport()(request);
}

/** Forward a host code only as an exact entry of the allow-list the operation declares for that status. */
async function readDeclaredHostFailureAsync(
  request: Parameters<RuntimeApiOperationTransport>[0],
  response: Response,
): Promise<Awaited<ReturnType<RuntimeApiOperationTransport>> | undefined> {
  const endpoints = manifest.infra.apis?.[request.apiId]?.endpoints ?? {};
  const endpoint = Object.values(endpoints).find(({ id }) => id === request.endpointId);
  const operation = endpoint?.operations[request.operationId];
  const declared =
    response.status === 400
      ? operation?.validationError
      : response.status === 409
        ? operation?.conflictError
        : undefined;
  if (declared === undefined) return undefined;

  const body: unknown = await response.json().catch(() => undefined);
  const value = declared.codePath
    .split('.')
    .reduce<unknown>(
      (current, key) =>
        typeof current === 'object' && current !== null
          ? Object.getOwnPropertyDescriptor(current, key)?.value
          : undefined,
      body,
    );
  const code = declared.codes.find((candidate) => candidate === value);
  if (code === undefined || !/^[a-z][a-z0-9_]{0,63}$/.test(code)) return undefined;

  return {
    diagnostics: [{ code, message: 'The API operation was rejected.', severity: 'error' }],
    ok: false,
  };
}
`;
