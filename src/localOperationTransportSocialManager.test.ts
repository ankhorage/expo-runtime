import { expect, test } from 'bun:test';

import type { ApiDefinitionRegistry } from '@ankhorage/contracts';

import { createLocalRuntimeOperationTransport } from './localOperationTransport';

const SOCIAL_MANAGER_APIS: ApiDefinitionRegistry = {
  social: {
    basePath: '/api/social',
    endpoints: {
      analytics: {
        id: 'analytics',
        kind: 'http',
        operations: {
          retrieve: {
            id: 'retrieve',
            intent: 'read',
            method: 'GET',
            protocol: 'http',
            request: {
              parameters: [
                { location: 'query', name: 'contentId', required: true },
                { location: 'query', name: 'metric', required: true },
                { default: 'day', location: 'query', name: 'granularity' },
              ],
            },
          },
        },
        path: '/analytics',
      },
    },
    id: 'social',
    origin: 'internal',
    protocol: 'rest',
  },
};

test('composes the released Social Manager base path, query values, and development bearer authentication', async () => {
  let request: Request | undefined;
  const transport = createLocalRuntimeOperationTransport({
    apis: SOCIAL_MANAGER_APIS,
    bearerToken: 'development-token',
    fetch: (input, init) => {
      request = new Request(input, init);
      return Promise.resolve(Response.json({ observations: [] }));
    },
    host: 'http://127.0.0.1:3333',
  });

  const result = await transport({
    apiId: 'social',
    endpointId: 'analytics',
    input: { contentId: 'post 1', metric: ['impressions', 'reactions'] },
    operationId: 'retrieve',
  });

  expect(result).toEqual({ data: { observations: [] }, diagnostics: [], ok: true });
  expect(request?.url).toBe(
    'http://127.0.0.1:3333/api/social/analytics?contentId=post+1&metric=impressions&metric=reactions&granularity=day',
  );
  expect(request?.headers.get('authorization')).toBe('Bearer development-token');
});
