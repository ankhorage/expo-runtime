/***
 * Render the generated operation transport property without referencing the optional Auth binding
 * when absent. The loopback transport serves only a local target without Auth: with Auth, every
 * operation carries the session of the signed-in caller, never a bundled credential. Configured
 * same-origin APIs are routed in front of both.
 */
export function createGeneratedRuntimeOperationTransportSource(
  authEnabled: boolean,
  environment: string | undefined,
  sameOriginEnabled: boolean,
): string {
  const localInternalTransportEnabled = environment === 'local' && !authEnabled;
  const transport = authEnabled
    ? `createGeneratedRuntimeOperationTransport(
          createAuthenticatedRuntimeOperationTransport(runtimeAuthPort),
          ${localInternalTransportEnabled},
        )`
    : `createGeneratedRuntimeOperationTransport(undefined, ${localInternalTransportEnabled})`;
  return sameOriginEnabled
    ? `operationTransport: routeSameOriginRuntimeOperations(${transport}),`
    : `operationTransport: ${transport},`;
}
