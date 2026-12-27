import type {
  CreateRuntimeOperationInvalidationSourceOptions,
  ExpoRuntimeOperationInvalidationSource,
} from '../../types/operationInvalidationSource';

import { createInvalidationStreamSource } from './createInvalidationStreamSource';
import { resolveAuthenticatedInternalHost } from './resolveAuthenticatedInternalHost';
import { resolveBearerToken } from './resolveBearerToken';

/***
 * Create the invalidation source for one declared subscription at the authenticated host. The token
 * is read for every connection and is sent only in the `authorization` header.
 */
export function createAuthenticatedInternalRuntimeOperationInvalidationSource(
  options: CreateRuntimeOperationInvalidationSourceOptions & {
    readonly readBearerTokenAsync: () => Promise<string | undefined>;
  },
): ExpoRuntimeOperationInvalidationSource {
  return createInvalidationStreamSource({
    apis: options.apis,
    fetch: options.fetch,
    host: resolveAuthenticatedInternalHost(options.host),
    readHeadersAsync: async () => {
      const token = resolveBearerToken(await options.readBearerTokenAsync());
      return token === undefined ? undefined : { authorization: `Bearer ${token}` };
    },
    target: options.target,
  });
}
