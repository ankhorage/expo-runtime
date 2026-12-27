import type { ApiDefinitionRegistry } from '@ankhorage/contracts';
import type { RuntimeOperationInvalidation } from '@ankhorage/runtime';

import type {
  ExpoRuntimeOperationInvalidationTarget,
  ExpoRuntimeStreamingFetch,
} from '../../types/operationInvalidation';
import type { ExpoRuntimeOperationInvalidationSource } from '../../types/operationInvalidationSource';

import { readInvalidationStreamAsync } from './readInvalidationStreamAsync';
import { resolveInternalOperationRequest } from './resolveInternalOperationRequest';
import { resolveInvalidationCapabilityIds } from './resolveInvalidationCapabilityIds';

const MAX_RETRY_DELAY_MS = 30_000;

/***
 * Create a shared, fail-closed invalidation stream for one declared internal API subscription.
 *
 * The stream is open only while at least one listener is registered. Every accepted connection
 * first invalidates all declared read identities once, because events sent before it are not
 * replayed. A dropped connection is
 * reopened with exponential backoff; a rejected one stays closed until `restart` or until every
 * listener has left and a new one arrives.
 */
export function createInvalidationStreamSource(
  options: CreateInvalidationStreamSourceOptions,
): ExpoRuntimeOperationInvalidationSource {
  const target = resolveTarget(options);
  const listeners = new Set<Listener>();
  let connection: AbortController | undefined;

  /*** Drop the current stream and, while anyone listens, open a new one with a fresh credential. */
  const restart = () => {
    connection?.abort();
    connection = undefined;
    if (target === undefined || listeners.size === 0) return;
    const controller = new AbortController();
    connection = controller;
    void runConnectionAsync(options, target, controller.signal, (invalidation) => {
      for (const listener of listeners) listener(invalidation);
    });
  };

  return {
    restart,
    subscribe: (listener) => {
      // A distinct entry per subscription keeps one disposer from removing another's listener.
      const entry: Listener = (invalidation) => listener(invalidation);
      listeners.add(entry);
      if (listeners.size === 1) restart();
      return () => {
        if (listeners.delete(entry) && listeners.size === 0) restart();
      };
    },
  };
}

interface CreateInvalidationStreamSourceOptions {
  readonly apis: ApiDefinitionRegistry;
  readonly fetch: ExpoRuntimeStreamingFetch;
  readonly host: undefined | URL;
  readonly target: ExpoRuntimeOperationInvalidationTarget;
  /*** Resolve the request headers, or nothing when no usable credential exists. */
  readonly readHeadersAsync: () => Promise<Record<string, string> | undefined>;
}

type Listener = (invalidation: RuntimeOperationInvalidation) => void;

interface StreamTarget {
  readonly capabilityIds: ReadonlyMap<string, string>;
  readonly url: string;
}

/*** Resolve the subscription URL only for a declared internal API at the trusted host. */
function resolveTarget(options: CreateInvalidationStreamSourceOptions): StreamTarget | undefined {
  const { apiId, operationId } = options.target;
  const api = Object.entries(options.apis).find(([id]) => id === apiId)?.[1];
  if (api?.origin !== 'internal' || options.host === undefined || operationId === '') {
    return undefined;
  }
  const request = resolveInternalOperationRequest({
    basePath: api.basePath,
    endpointPath: `/subscriptions/${encodeURIComponent(operationId)}`,
    host: options.host,
    input: {},
    operation: { id: operationId, intent: 'read', protocol: 'http' },
  });
  return request === undefined
    ? undefined
    : { capabilityIds: resolveInvalidationCapabilityIds(apiId, api), url: request.url.href };
}

/*** Keep one subscription open until it is aborted, rejected, or lacks a credential. */
async function runConnectionAsync(
  options: CreateInvalidationStreamSourceOptions,
  target: StreamTarget,
  signal: AbortSignal,
  publish: Listener,
): Promise<void> {
  let delay = 1_000;
  /*** Deliver qualified read identities unless this connection was disposed. */
  const deliver = (capabilities: readonly string[]) => {
    if (!signal.aborted && capabilities.length > 0) publish({ capabilities });
  };
  while (!signal.aborted) {
    const retry = await openStreamAsync(options, target, signal, {
      onConnected: () => deliver([...new Set(target.capabilityIds.values())]),
      onCapabilities: (capabilities) => {
        delay = 1_000;
        deliver(capabilities.flatMap((name) => target.capabilityIds.get(name) ?? []));
      },
    });
    if (!retry) return;
    await delayAsync(delay, signal);
    delay = Math.min(delay * 2, MAX_RETRY_DELAY_MS);
  }
}

/*** Consume one response and report whether reconnecting could succeed. */
async function openStreamAsync(
  options: CreateInvalidationStreamSourceOptions,
  target: StreamTarget,
  signal: AbortSignal,
  handlers: {
    readonly onCapabilities: (capabilities: readonly string[]) => void;
    readonly onConnected: () => void;
  },
): Promise<boolean> {
  try {
    const headers = await options.readHeadersAsync();
    if (headers === undefined || signal.aborted) return false;
    const response = await options.fetch(target.url, {
      headers: { ...headers, accept: 'text/event-stream' },
      redirect: 'error',
      signal,
    });
    const isStream = response.headers.get('content-type')?.startsWith('text/event-stream') === true;
    if (response.ok && isStream && response.body !== null) {
      handlers.onConnected();
      await readInvalidationStreamAsync(response.body, handlers.onCapabilities);
      return true;
    }
    await response.body?.cancel().catch(() => undefined);
    return response.status >= 500 || [401, 408, 429].includes(response.status);
  } catch {
    return true;
  }
}

/*** Wait for the retry delay, ending early when the subscription is aborted. */
function delayAsync(milliseconds: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    /*** Release the timer and the abort listener exactly once. */
    const finish = () => {
      clearTimeout(timer);
      signal.removeEventListener('abort', finish);
      resolve();
    };
    const timer = setTimeout(finish, milliseconds);
    signal.addEventListener('abort', finish);
    if (signal.aborted) finish();
  });
}
