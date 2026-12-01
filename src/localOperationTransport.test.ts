import type { ApiDefinitionRegistry } from '@ankhorage/contracts';
import { expect, test } from 'bun:test';

import { createLocalRuntimeOperationTransport } from './localOperationTransport';

const APIS: ApiDefinitionRegistry = {
  studio: {
    basePath: '/',
    endpoints: {
      projects: {
        id: 'projects',
        kind: 'http',
        operations: {
          createProject: {
            id: 'createProject',
            intent: 'create',
            method: 'POST',
            path: '/projects',
            protocol: 'http',
            request: { parameters: [{ location: 'body', name: 'name' }] },
          },
          openProject: {
            id: 'openProject',
            intent: 'read',
            method: 'GET',
            path: '/projects/{id}',
            protocol: 'http',
            request: { parameters: [{ location: 'path', name: 'id' }] },
          },
        },
      },
    },
    id: 'studio',
    origin: 'internal',
    protocol: 'rest',
  },
};

test('executes a declared local operation with its method, encoded path parameter, and result', async () => {
  const calls: Request[] = [];
  const transport = createLocalRuntimeOperationTransport({
    apis: APIS,
    fetch: (input, init) => {
      calls.push(new Request(input, init));
      return Promise.resolve(Response.json({ id: 'project 1' }));
    },
    host: 'http://127.0.0.1:3333',
  });

  const result = await transport({
    apiId: 'studio',
    endpointId: 'projects',
    input: { id: 'project 1' },
    operationId: 'openProject',
  });
  expect(result).toEqual({ data: { id: 'project 1' }, diagnostics: [], ok: true });
  expect(calls).toHaveLength(1);
  expect(calls[0]?.method).toBe('GET');
  expect(calls[0]?.url).toBe('http://127.0.0.1:3333/projects/project%201');
});

test('serializes declared local operation body parameters', async () => {
  let request: Request | undefined;
  const transport = createLocalRuntimeOperationTransport({
    apis: APIS,
    fetch: (input, init) => {
      request = new Request(input, init);
      return Promise.resolve(Response.json({ ok: true }));
    },
    host: 'http://127.0.0.1:3333',
  });

  await transport({
    apiId: 'studio',
    endpointId: 'projects',
    input: { name: 'Studio' },
    operationId: 'createProject',
  });
  expect(await request?.text()).toBe('{"name":"Studio"}');
  expect(request?.headers.get('content-type')).toBe('application/json');
});

test('fails closed without a loopback host or a declared internal operation', async () => {
  const fetch = () => Promise.resolve(Response.json({ unexpected: true }));
  const remoteTransport = createLocalRuntimeOperationTransport({
    apis: APIS,
    fetch,
    host: 'https://example.com',
  });
  const externalTransport = createLocalRuntimeOperationTransport({
    apis: {
      ...APIS,
      studio: { ...APIS.studio, origin: 'external', baseUrl: 'https://example.com' },
    },
    fetch,
    host: 'http://127.0.0.1:3333',
  });

  const remoteResult = await remoteTransport({
    apiId: 'studio',
    endpointId: 'projects',
    input: {},
    operationId: 'openProject',
  });
  const externalResult = await externalTransport({
    apiId: 'studio',
    endpointId: 'projects',
    input: {},
    operationId: 'openProject',
  });
  expect(remoteResult).toMatchObject({ ok: false });
  expect(externalResult).toMatchObject({ ok: false });
});
