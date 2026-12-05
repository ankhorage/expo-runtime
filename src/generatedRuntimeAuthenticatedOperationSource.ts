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
  return async ({ apiId, endpointId, input, operationId }) => {
    const session = await auth.getSession().catch(() => undefined);
    const accessToken = session?.ok ? session.data.accessToken.trim() : undefined;
    const host = resolveAuthenticatedRuntimeOperationHost();
    if (!accessToken || !host)
      return createUnavailableRuntimeOperationTransport()({
        apiId,
        endpointId,
        input,
        operationId,
      });
    try {
      const serializedInput = await serializeUploadAssetInputAsync(input);
      if (serializedInput === undefined)
        return createUnavailableRuntimeOperationTransport()({
          apiId,
          endpointId,
          input,
          operationId,
        });
      const response = await fetch(
        new URL(
          \`/api/runtime/external/\${encodeURIComponent(apiId)}/\${encodeURIComponent(endpointId)}/\${encodeURIComponent(operationId)}\`,
          host,
        ),
        {
          body: JSON.stringify({ input: serializedInput }),
          headers: { authorization: \`Bearer \${accessToken}\`, 'content-type': 'application/json' },
          method: 'POST',
        },
      );
      if (!response.ok)
        return createUnavailableRuntimeOperationTransport()({
          apiId,
          endpointId,
          input,
          operationId,
        });
      const data = await readAuthenticatedMediaResponseAsync(response);
      if (data === undefined)
        return createUnavailableRuntimeOperationTransport()({
          apiId,
          endpointId,
          input,
          operationId,
        });
      return { data, diagnostics: [], ok: true };
    } catch {
      return createUnavailableRuntimeOperationTransport()({
        apiId,
        endpointId,
        input,
        operationId,
      });
    }
  };
}
`;
