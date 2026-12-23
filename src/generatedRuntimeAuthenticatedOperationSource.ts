import type { GeneratedAuthProvider } from './generatedAuthProvider';
import { createGeneratedRuntimeAuthenticatedHostSource } from './generatedRuntimeAuthenticatedHostSource';

/*** Render the authenticated operation transport with local asset serialization and token-free media response handling. */
export function createGeneratedRuntimeAuthenticatedOperationSource(
  authProvider: GeneratedAuthProvider,
): string {
  return `${createGeneratedRuntimeAuthenticatedHostSource(authProvider)}\n${AUTHENTICATED_OPERATION_TRANSPORT_SOURCE}`;
}

const AUTHENTICATED_OPERATION_TRANSPORT_SOURCE = `/** Execute only declared operation identity and binding input against the configured trusted host. */
function createAuthenticatedRuntimeOperationTransport(
  auth: Pick<typeof runtimeAuthPort, 'getSession'>,
): RuntimeApiOperationTransport {
  return async (request) => {
    const session = await auth.getSession().catch(() => undefined);
    const accessToken = session?.ok ? session.data.accessToken.trim() : undefined;
    const host = resolveAuthenticatedRuntimeOperationHost();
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
  if (!response.ok) {
    const failure = await readDeclaredHostValidationFailureAsync(request, response);
    return failure ?? createUnavailableRuntimeOperationTransport()(request);
  }
  const data = await readAuthenticatedMediaResponseAsync(response);
  if (data === undefined) return createUnavailableRuntimeOperationTransport()(request);
  return { data, diagnostics: [], ok: true };
}

/** Forward a host validation code only when the operation's declared HTTP 400 response enumerates it. */
async function readDeclaredHostValidationFailureAsync(
  request: Parameters<RuntimeApiOperationTransport>[0],
  response: Response,
): Promise<Awaited<ReturnType<RuntimeApiOperationTransport>> | undefined> {
  const endpoints = manifest.infra.apis?.[request.apiId]?.endpoints ?? {};
  const endpoint = Object.values(endpoints).find(({ id }) => id === request.endpointId);
  const declared = endpoint?.operations[request.operationId]?.response;
  if (response.status !== 400 || Number(declared?.status) !== 400) return undefined;
  const declaredCodes = declared?.schema?.properties?.error?.properties?.code?.enum;
  if (declaredCodes === undefined) return undefined;

  const body: unknown = await response.json().catch(() => undefined);
  if (typeof body !== 'object' || body === null || !('error' in body)) return undefined;
  const { error } = body;
  if (typeof error !== 'object' || error === null || !('code' in error)) return undefined;
  const { code } = error;
  if (typeof code !== 'string' || !/^[a-z][a-z0-9_]{0,63}$/.test(code)) return undefined;
  if (!declaredCodes.includes(code)) return undefined;

  return {
    diagnostics: [{ code, message: 'The API operation was rejected.', severity: 'error' }],
    ok: false,
  };
}
`;
