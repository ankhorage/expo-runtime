/*** Render the generated operation transport property without referencing the optional Auth binding when absent. */
export function createRuntimeOperationTransportSource(
  authEnabled: boolean,
  environment: string | undefined,
): string {
  const localInternalTransportEnabled = environment === 'local';
  return authEnabled
    ? `operationTransport: createGeneratedRuntimeOperationTransport(
          createAuthenticatedRuntimeOperationTransport(runtimeAuthPort),
        ),`
    : `operationTransport: createGeneratedRuntimeOperationTransport(undefined, ${localInternalTransportEnabled}),`;
}
