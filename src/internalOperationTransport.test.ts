import { expect, test } from 'bun:test';
import { runInNewContext } from 'node:vm';

import { type ApiDefinitionRegistry, isSerializableValue } from '@ankhorage/contracts';
import type { RuntimeApiOperationTransportInput } from '@ankhorage/runtime';

import { createGeneratedRuntimeAuthenticatedOperationSource } from './generatedRuntimeAuthenticatedOperationSource';
import {
  createAuthenticatedInternalRuntimeOperationTransport,
  createLocalRuntimeOperationTransport,
} from './localOperationTransport';
import { readAuthenticatedMediaResponseAsync } from './uploadAsset';

const TRUSTED_HOST_APIS: ApiDefinitionRegistry = {
  projects: {
    basePath: '/api/',
    endpoints: {
      files: {
        id: 'files',
        kind: 'http',
        operations: {
          download: {
            id: 'download',
            intent: 'read',
            method: 'GET',
            path: '/files/{fileId}',
            protocol: 'http',
            request: {
              parameters: [
                { location: 'path', name: 'fileId', required: true },
                { default: false, location: 'query', name: 'download' },
              ],
            },
          },
        },
        path: '/host',
      },
      records: {
        id: 'records',
        kind: 'database',
        operations: {
          update: {
            database: {
              collection: 'records',
              dataSourceId: 'primary',
              operations: ['update'],
            },
            id: 'update',
            intent: 'update',
            method: 'PUT',
            path: '/{recordId}/',
            protocol: 'database',
            request: {
              parameters: [
                { location: 'path', name: 'recordId', required: true },
                { location: 'body', name: 'title', required: true },
              ],
            },
          },
        },
        path: '/records/',
      },
    },
    id: 'projects',
    origin: 'internal',
    protocol: 'rest',
  },
};

const REQUESTS: readonly RuntimeApiOperationTransportInput[] = [
  {
    apiId: 'projects',
    endpointId: 'files',
    input: { fileId: 'file 1' },
    operationId: 'download',
  },
  {
    apiId: 'projects',
    endpointId: 'records',
    input: { recordId: 'record-1', title: 'One' },
    operationId: 'update',
  },
];

/** Execute the generated authenticated transport with a fixed trusted-host response. */
function executeGeneratedAsync(
  apis: ApiDefinitionRegistry,
  request: RuntimeApiOperationTransportInput,
  calls: Request[],
): Promise<unknown> {
  const source = new Bun.Transpiler({ loader: 'ts' }).transformSync(
    createGeneratedRuntimeAuthenticatedOperationSource('supabase'),
  );
  return runInNewContext(
    `${source}
createAuthenticatedRuntimeOperationTransport(auth)(request)`,
    {
      URL,
      URLSearchParams,
      auth: { getSession: () => Promise.resolve({ data: { accessToken: 'token' }, ok: true }) },
      createAuthenticatedInternalRuntimeOperationTransport,
      createUnavailableRuntimeOperationTransport: () => () =>
        Promise.resolve({ diagnostics: [], ok: false }),
      fetch: (input: RequestInfo | URL, init?: RequestInit) => {
        calls.push(new Request(input, init));
        return Promise.resolve(Response.json({ ok: true }));
      },
      isSerializableValue,
      manifest: { infra: { apis } },
      process: { env: { EXPO_PUBLIC_ANKH_RUNTIME_HOST_URL: 'https://host.example' } },
      readAuthenticatedMediaResponseAsync,
      request,
      serializeUploadAssetInputAsync: (input: unknown) => Promise.resolve(input),
    },
  ) as Promise<unknown>;
}

/** Assert the route, method, authentication, and serialized body common to both transport boundaries. */
async function expectTrustedHostCallsAsync(calls: readonly Request[], host: string): Promise<void> {
  expect(calls.map(({ method, url }) => `${method} ${url}`)).toEqual([
    `GET ${host}/api/host/files/file%201?download=false`,
    `PUT ${host}/api/records/record-1/`,
  ]);
  expect(calls.map((call) => call.headers.get('authorization'))).toEqual([
    host.startsWith('http://127.0.0.1') ? 'Bearer development-token' : 'Bearer token',
    host.startsWith('http://127.0.0.1') ? 'Bearer development-token' : 'Bearer token',
  ]);
  expect(calls.map((call) => call.headers.get('content-type'))).toEqual([null, 'application/json']);
  expect(await calls[1]?.text()).toBe('{"title":"One"}');
}

test('routes declared internal HTTP and database operations through every route component locally', async () => {
  const calls: Request[] = [];
  const transport = createLocalRuntimeOperationTransport({
    apis: TRUSTED_HOST_APIS,
    bearerToken: 'development-token',
    fetch: (input, init) => {
      calls.push(new Request(input, init));
      return Promise.resolve(Response.json({ ok: true }));
    },
    host: 'http://127.0.0.1:3333',
  });

  await Promise.all(REQUESTS.map(transport));

  await expectTrustedHostCallsAsync(calls, 'http://127.0.0.1:3333');
});

test('routes declared internal HTTP and database operations through the authenticated trusted host', async () => {
  const calls: Request[] = [];

  await Promise.all(
    REQUESTS.map((request) => executeGeneratedAsync(TRUSTED_HOST_APIS, request, calls)),
  );

  await expectTrustedHostCallsAsync(calls, 'https://host.example');
});

test('keeps external API operations on the existing authenticated broker', async () => {
  const calls: Request[] = [];
  const apis: ApiDefinitionRegistry = {
    external: {
      baseUrl: 'https://api.example',
      endpoints: {
        records: {
          id: 'records',
          kind: 'http',
          operations: {
            request: { id: 'request', intent: 'read', protocol: 'http' },
          },
        },
      },
      id: 'external',
      origin: 'external',
      protocol: 'rest',
    },
  };

  const result = await executeGeneratedAsync(
    apis,
    {
      apiId: 'external',
      endpointId: 'records',
      input: { title: 'One' },
      operationId: 'request',
    },
    calls,
  );

  expect(calls).toHaveLength(1);
  expect(result).toMatchObject({ data: { ok: true }, ok: true });
  expect(calls[0]?.method).toBe('POST');
  expect(calls[0]?.url).toBe('https://host.example/api/runtime/external/external/records/request');
  expect(await calls[0]?.text()).toBe('{"input":{"title":"One"}}');
});
