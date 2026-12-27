import type { ApiDefinitionRegistry } from '@ankhorage/contracts';
import type { RuntimeOperationInvalidationSource } from '@ankhorage/runtime';

import type {
  ExpoRuntimeOperationInvalidationTarget,
  ExpoRuntimeStreamingFetch,
} from './operationInvalidation';

export interface CreateRuntimeOperationInvalidationSourceOptions {
  readonly apis: ApiDefinitionRegistry;
  readonly fetch: ExpoRuntimeStreamingFetch;
  readonly host: string | undefined;
  readonly target: ExpoRuntimeOperationInvalidationTarget;
}

export type ExpoRuntimeOperationInvalidationSource = RuntimeOperationInvalidationSource & {
  /*** Drop the open stream and reconnect with the current credential. */
  readonly restart: () => void;
};
