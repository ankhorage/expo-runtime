import type { InternalRestApiDefinition } from '@ankhorage/contracts';

/***
 * Map each declared owner capability of a read operation to the `api.<apiId>.<operationId>` identity
 * that screen loaders name. Undeclared and non-read capabilities have no entry.
 */
export function resolveInvalidationCapabilityIds(
  apiId: string,
  api: InternalRestApiDefinition,
): ReadonlyMap<string, string> {
  const operations = Object.values(api.endpoints).flatMap((endpoint) =>
    Object.entries(endpoint.operations),
  );
  return new Map(
    Object.values(api.handlers ?? {}).flatMap((handler) =>
      operations
        .filter(
          ([, operation]) => operation.id === handler.operationId && operation.intent === 'read',
        )
        .map(([operationId]) => [handler.capability, `api.${apiId}.${operationId}`] as const),
    ),
  );
}
