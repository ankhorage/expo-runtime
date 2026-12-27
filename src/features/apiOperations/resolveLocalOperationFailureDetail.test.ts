import { expect, test } from 'bun:test';

import type { ApiDefinitionRegistry, DataOperationConfig } from '@ankhorage/contracts';

import {
  createAuthenticatedInternalRuntimeOperationTransport,
  createLocalRuntimeOperationTransport,
} from '../../localOperationTransport';

const OPERATION: DataOperationConfig = {
  id: 'import',
  intent: 'create',
  method: 'POST',
  protocol: 'http',
  response: { status: 200, schema: { type: 'object' } },
  validationError: { codePath: 'error.code', codes: ['invalid_rows'] },
  failureDetail: {
    codePath: 'error.code',
    cases: [400, 500].map((status) => ({
      code: status === 400 ? 'invalid_rows' : 'import_interrupted',
      details: [{ name: 'importedCount', path: 'error.imported', type: 'integer' }],
      status,
    })),
  },
};

const APIS: ApiDefinitionRegistry = {
  app: {
    basePath: '/',
    endpoints: {
      import: { id: 'import', kind: 'http', operations: { import: OPERATION }, path: '/import' },
    },
    id: 'app',
    origin: 'internal',
    protocol: 'rest',
  },
};

const REQUEST = { apiId: 'app', endpointId: 'import', input: {}, operationId: 'import' };

const UNAVAILABLE = {
  diagnostics: [
    { code: 'adapter-error', message: 'The API operation is unavailable.', severity: 'error' },
  ],
  ok: false,
} as const;

const TRANSPORTS = [
  ['local', createLocalRuntimeOperationTransport],
  ['authenticated internal', createAuthenticatedInternalRuntimeOperationTransport],
] as const;

/** Run one transport against one fixed host response. */
function executeAsync(createTransport: (typeof TRANSPORTS)[number][1], response: Response) {
  return createTransport({
    apis: APIS,
    bearerToken: 'token',
    fetch: (() => Promise.resolve(response)) as unknown as typeof fetch,
    host: 'http://127.0.0.1:3333',
  })(REQUEST);
}

/** Build a failed host response that also carries values which must never be forwarded. */
function respond(status: number, code: string, imported: unknown = 3): Response {
  return Response.json(
    { error: { code, imported, message: 'secret' }, token: 'secret' },
    { status },
  );
}

test('forwards only the declared failure detail of a matching response', async () => {
  for (const [, createTransport] of TRANSPORTS) {
    expect(await executeAsync(createTransport, respond(400, 'invalid_rows'))).toEqual({
      diagnostics: [
        { code: 'invalid_rows', message: 'The API operation was rejected.', severity: 'error' },
      ],
      failureDetail: { importedCount: 3 },
      ok: false,
    });
    expect(await executeAsync(createTransport, respond(500, 'import_interrupted'))).toEqual({
      ...UNAVAILABLE,
      failureDetail: { importedCount: 3 },
    });
  }
});

for (const [name, createTransport] of TRANSPORTS) {
  test(`${name} transport adds no detail to unmatched, malformed or undeclared responses`, async () => {
    const responses = [
      respond(500, 'invalid_rows'),
      respond(500, 'unknown_code'),
      respond(500, 'import_interrupted', 'secret'),
      respond(502, 'import_interrupted'),
      new Response('not json', { status: 500 }),
    ];

    for (const response of responses) {
      expect(await executeAsync(createTransport, response)).toEqual(UNAVAILABLE);
    }
  });
}

test('leaves the body of a failure with an undeclared status unread', async () => {
  const response = respond(502, 'import_interrupted');

  await executeAsync(createLocalRuntimeOperationTransport, response);

  expect(response.bodyUsed).toBe(false);
});
