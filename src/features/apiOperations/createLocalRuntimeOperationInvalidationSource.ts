import type {
  CreateRuntimeOperationInvalidationSourceOptions,
  ExpoRuntimeOperationInvalidationSource,
} from '../../types/operationInvalidationSource';

import { createInvalidationStreamSource } from './createInvalidationStreamSource';
import { resolveBearerToken } from './resolveBearerToken';
import { resolveLocalHost } from './resolveLocalHost';

/***
 * Create the invalidation source for one declared subscription at the loopback development host,
 * with the same optional development credential as the local operation transport.
 */
export function createLocalRuntimeOperationInvalidationSource(
  options: CreateRuntimeOperationInvalidationSourceOptions & {
    readonly bearerToken?: string | undefined;
  },
): ExpoRuntimeOperationInvalidationSource {
  const { bearerToken } = options;
  const token = resolveBearerToken(bearerToken);
  return createInvalidationStreamSource({
    apis: options.apis,
    fetch: options.fetch,
    host: resolveLocalHost(options.host),
    readHeadersAsync: () => {
      if (bearerToken === undefined) return Promise.resolve({});
      return Promise.resolve(
        token === undefined ? undefined : { authorization: `Bearer ${token}` },
      );
    },
    target: options.target,
  });
}
