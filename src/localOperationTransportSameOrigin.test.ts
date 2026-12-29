import { expect, test } from 'bun:test';

import type { ApiDefinitionRegistry } from '@ankhorage/contracts';

import { createSameOriginInternalRuntimeOperationTransport } from './localOperationTransport';

const APIS: ApiDefinitionRegistry = {
  graph: {
    basePath: '/api',
    endpoints: {
      actions: {
        id: 'actions',
        kind: 'http',
        operations: {
          build: {
            id: 'build',
            intent: 'action',
            method: 'POST',
            path: '/dependency-graph',
            protocol: 'http',
          },
        },
      },
    },
    id: 'graph',
    origin: 'internal',
    protocol: 'rest',
  },
};
const INPUT = { apiId: 'graph', endpointId: 'actions', input: {}, operationId: 'build' };

test('sends a declared operation to the page origin with cookies only', async () => {
  const requests: { readonly init: RequestInit | undefined; readonly url: string }[] = [];
  const transport = createSameOriginInternalRuntimeOperationTransport({
    apis: APIS,
    fetch: createFetch((url, init) => requests.push({ init, url })),
    origin: 'http://atlas.local',
  });

  expect(await transport(INPUT)).toEqual({ data: { built: true }, diagnostics: [], ok: true });
  expect(requests.map(({ url }) => url)).toEqual(['http://atlas.local/api/dependency-graph']);
  expect(requests[0]?.init).toMatchObject({
    credentials: 'same-origin',
    headers: {},
    method: 'POST',
    redirect: 'error',
  });
});

test('fails closed without a usable origin or a declared operation', async () => {
  const requests: string[] = [];
  const fetch = createFetch((url) => requests.push(url));
  const results = await Promise.all([
    ...[undefined, 'null', 'file:///app', 'http://atlas.local/nested'].map((origin) =>
      createSameOriginInternalRuntimeOperationTransport({ apis: APIS, fetch, origin })(INPUT),
    ),
    createSameOriginInternalRuntimeOperationTransport({
      apis: APIS,
      fetch,
      origin: 'http://atlas.local',
    })({ ...INPUT, operationId: 'undeclared' }),
  ]);

  expect(results.map(({ ok }) => ok)).toEqual([false, false, false, false, false]);
  expect(requests).toEqual([]);
});

/*** Record every request and answer it with one JSON result. */
function createFetch(record: (url: string, init: RequestInit | undefined) => void): typeof fetch {
  return Object.assign(
    (url: Parameters<typeof fetch>[0], init?: RequestInit) => {
      record(url instanceof Request ? url.url : url.toString(), init);
      return Promise.resolve(Response.json({ built: true }));
    },
    { preconnect: fetch.preconnect },
  );
}
