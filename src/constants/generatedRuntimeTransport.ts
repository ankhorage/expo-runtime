export const LOCAL_TRANSPORT_SOURCE = `const localRuntimeOperationTransport = createLocalRuntimeOperationTransport({
  apis: manifest.infra.apis ?? {},
  bearerToken: typeof process.env.EXPO_PUBLIC_ANKH_LOCAL_RUNTIME_BEARER_TOKEN === 'string' ? process.env.EXPO_PUBLIC_ANKH_LOCAL_RUNTIME_BEARER_TOKEN : undefined,
  host: typeof process.env.EXPO_PUBLIC_ANKH_LOCAL_RUNTIME_HOST_URL === 'string' ? process.env.EXPO_PUBLIC_ANKH_LOCAL_RUNTIME_HOST_URL : undefined,
});`;

export const AUTHENTICATED_TRANSPORT_ROUTING = `return (input) => authenticatedTransport?.(input) ?? createUnavailableRuntimeOperationTransport()(input);`;
export const LOCAL_TRANSPORT_ROUTING = `return (input) =>
    localInternalTransportEnabled && manifest.infra.apis?.[input.apiId]?.origin === 'internal'
      ? localRuntimeOperationTransport(input)
      : createUnavailableRuntimeOperationTransport()(input);`;
