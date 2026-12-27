/** The host-declared invalidation subscription of one internal API. */
export interface ExpoRuntimeOperationInvalidationTarget {
  readonly apiId: string;
  readonly operationId: string;
}

/** The part of a streaming response that the invalidation transport reads. */
export interface ExpoRuntimeStreamingResponse {
  readonly body: null | ReadableStream<Uint8Array>;
  readonly headers: { get(name: string): null | string };
  readonly ok: boolean;
  readonly status: number;
}

/** A streaming-capable fetch, such as `fetch` from `expo/fetch` or a browser `fetch`. */
export type ExpoRuntimeStreamingFetch = (
  url: string,
  init: {
    readonly headers: Record<string, string>;
    readonly redirect: 'error';
    readonly signal: AbortSignal;
  },
) => Promise<ExpoRuntimeStreamingResponse>;
