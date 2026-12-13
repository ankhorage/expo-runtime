import { expect, test } from 'bun:test';

import type { ApiDefinitionRegistry } from '@ankhorage/contracts';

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
            request: {
              parameters: [{ location: 'body', name: 'name' }],
              schema: { type: 'object' },
            },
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

const STUDIO_APIS: ApiDefinitionRegistry = {
  studio: {
    basePath: '/',
    endpoints: {
      templates: {
        id: 'templates',
        kind: 'http',
        operations: { list: { id: 'list', intent: 'action', method: 'GET', protocol: 'http' } },
        path: '/templates',
      },
      projects: {
        id: 'projects',
        kind: 'http',
        operations: {
          create: { id: 'create', intent: 'create', method: 'POST', protocol: 'http' },
          list: { id: 'list', intent: 'read', method: 'GET', protocol: 'http' },
        },
        path: '/projects',
      },
      project: {
        id: 'project',
        kind: 'http',
        operations: {
          read: { id: 'read', intent: 'read', method: 'GET', protocol: 'http' },
          save: { id: 'save', intent: 'update', method: 'PUT', protocol: 'http' },
        },
        path: '/projects/:projectId',
      },
      projectReload: {
        id: 'project-reload',
        kind: 'http',
        operations: {
          reload: { id: 'reload', intent: 'read', method: 'GET', protocol: 'http' },
        },
        path: '/projects/:projectId/reload',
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
    readNativeBytes: (uri) =>
      Promise.resolve(
        uri === 'file:///cache/avatar.png' ? new Uint8Array([137, 80, 78, 71]) : null,
      ),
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

test('returns a serializable null result for a successful no-content response', async () => {
  const transport = createLocalRuntimeOperationTransport({
    apis: APIS,
    fetch: () => Promise.resolve(new Response(null, { status: 204 })),
    host: 'http://127.0.0.1:3333',
  });

  expect(
    await transport({
      apiId: 'studio',
      endpointId: 'projects',
      input: { id: 'project' },
      operationId: 'openProject',
    }),
  ).toEqual({ data: null, diagnostics: [], ok: true });
});

test('rejects redirects and paths that URL normalization would resolve outside the declared route', async () => {
  let redirect: RequestRedirect | undefined;
  const fetch = (_input: RequestInfo | URL, init?: RequestInit) => {
    redirect = init?.redirect;
    return Promise.resolve(Response.json({ ok: true }));
  };
  const transport = createLocalRuntimeOperationTransport({
    apis: APIS,
    fetch,
    host: 'http://127.0.0.1:3333',
  });

  await transport({
    apiId: 'studio',
    endpointId: 'projects',
    input: { id: 'project' },
    operationId: 'openProject',
  });
  expect(redirect).toBe('error');

  const normalizedPathTransport = createLocalRuntimeOperationTransport({
    apis: {
      ...APIS,
      studio: {
        ...APIS.studio,
        endpoints: {
          ...APIS.studio.endpoints,
          projects: { ...APIS.studio.endpoints.projects, path: '/projects/%2e%2e/undeclared' },
        },
      },
    },
    fetch,
    host: 'http://127.0.0.1:3333',
  });
  const result = await normalizedPathTransport({
    apiId: 'studio',
    endpointId: 'projects',
    input: {},
    operationId: 'openProject',
  });
  expect(result).toMatchObject({ ok: false });
});

test('supports the six Studio API operations with declared paths and Runtime body input', async () => {
  const calls: Request[] = [];
  const transport = createLocalRuntimeOperationTransport({
    apis: STUDIO_APIS,
    fetch: (input, init) => {
      calls.push(new Request(input, init));
      return Promise.resolve(Response.json({ ok: true }));
    },
    host: 'http://127.0.0.1:3333',
  });

  await Promise.all([
    transport({ apiId: 'studio', endpointId: 'templates', input: {}, operationId: 'list' }),
    transport({ apiId: 'studio', endpointId: 'projects', input: {}, operationId: 'list' }),
    transport({
      apiId: 'studio',
      endpointId: 'projects',
      input: { body: { name: 'Studio' } },
      operationId: 'create',
    }),
    transport({
      apiId: 'studio',
      endpointId: 'project',
      input: { body: { ignored: true }, projectId: 'one' },
      operationId: 'read',
    }),
    transport({
      apiId: 'studio',
      endpointId: 'project',
      input: { body: { manifest: {}, expectedRevisionId: 'revision' }, projectId: 'one' },
      operationId: 'save',
    }),
    transport({
      apiId: 'studio',
      endpointId: 'project-reload',
      input: { projectId: 'one' },
      operationId: 'reload',
    }),
  ]);

  expect(calls.map((call) => `${call.method} ${new URL(call.url).pathname}`)).toEqual([
    'GET /templates',
    'GET /projects',
    'POST /projects',
    'GET /projects/one',
    'PUT /projects/one',
    'GET /projects/one/reload',
  ]);
  expect(await calls[2]?.text()).toBe('{"name":"Studio"}');
  expect(await calls[3]?.text()).toBe('');
  expect(await calls[4]?.text()).toBe('{"manifest":{},"expectedRevisionId":"revision"}');
});

test('fails closed without a loopback host or a declared internal operation', async () => {
  const calls: Request[] = [];
  const fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push(new Request(input, init));
    return Promise.resolve(Response.json({ unexpected: true }));
  };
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
  expect(calls).toHaveLength(0);
});

test('rejects unsafe internal base paths before forwarding a configured bearer credential', async () => {
  const calls: Request[] = [];
  const transport = createLocalRuntimeOperationTransport({
    apis: {
      ...APIS,
      studio: { ...APIS.studio, basePath: '/%2e%2e/outside' },
    },
    bearerToken: 'development-token',
    fetch: (input, init) => {
      calls.push(new Request(input, init));
      return Promise.resolve(Response.json({ unexpected: true }));
    },
    host: 'http://127.0.0.1:3333',
  });

  const result = await transport({
    apiId: 'studio',
    endpointId: 'projects',
    input: { id: 'project' },
    operationId: 'openProject',
  });

  expect(result).toMatchObject({ ok: false });
  expect(calls).toHaveLength(0);
});
