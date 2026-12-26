import { expect, test } from 'bun:test';
import { runInNewContext } from 'node:vm';

import type { ApiDefinitionRegistry, DataOperationConfig } from '@ankhorage/contracts';

import { createGeneratedRuntimeAuthenticatedOperationSource } from '../../generatedRuntimeAuthenticatedOperationSource';
import {
  createAuthenticatedInternalRuntimeOperationTransport,
  createLocalRuntimeOperationTransport,
} from '../../localOperationTransport';
import { readAuthenticatedMediaResponseAsync } from '../../uploadAsset';

import { resolveLocalOperationResultAsync } from './resolveLocalOperationResultAsync';

const OPERATION: DataOperationConfig = {
  id: 'schedule',
  intent: 'create',
  method: 'POST',
  protocol: 'http',
  response: { status: 200, schema: { type: 'object' } },
  validationError: { codePath: 'error.code', codes: ['past_local_time', 'Not A Safe Code'] },
};

const REQUEST = { apiId: 'app', endpointId: 'schedule', input: {}, operationId: 'schedule' };

const UNAVAILABLE = {
  diagnostics: [
    { code: 'adapter-error', message: 'The API operation is unavailable.', severity: 'error' },
  ],
  ok: false,
};

const REJECTED = {
  diagnostics: [
    { code: 'past_local_time', message: 'The API operation was rejected.', severity: 'error' },
  ],
  ok: false,
};

/** Declare the one internal API that both transports resolve the operation from. */
function createApis(operation: DataOperationConfig): ApiDefinitionRegistry {
  return {
    app: {
      basePath: '/',
      endpoints: {
        schedule: {
          id: 'schedule',
          kind: 'http',
          operations: { schedule: operation },
          path: '/schedule',
        },
      },
      id: 'app',
      origin: 'internal',
      protocol: 'rest',
    },
  };
}

/** Run the local development transport against one fixed host response. */
function executeLocalAsync(operation: DataOperationConfig, respond: () => Response) {
  return createLocalRuntimeOperationTransport({
    apis: createApis(operation),
    fetch: (() => Promise.resolve(respond())) as unknown as typeof fetch,
    host: 'http://127.0.0.1:3333',
  })(REQUEST);
}

/** Evaluate the emitted authenticated transport against one fixed host response. */
function executeGeneratedAsync(operation: DataOperationConfig, respond: () => Response) {
  const source = new Bun.Transpiler({ loader: 'ts' }).transformSync(
    createGeneratedRuntimeAuthenticatedOperationSource('supabase'),
  );
  const session = { ok: true, data: { accessToken: 'token' } };

  return runInNewContext(
    `${source}
createAuthenticatedRuntimeOperationTransport(auth)(request)`,
    {
      URL,
      URLSearchParams,
      auth: { getSession: () => Promise.resolve(session) },
      createAuthenticatedInternalRuntimeOperationTransport,
      createUnavailableRuntimeOperationTransport: () => () => Promise.resolve(UNAVAILABLE),
      readAuthenticatedMediaResponseAsync,
      fetch: () => Promise.resolve(respond()),
      manifest: { infra: { apis: createApis(operation) } },
      process: { env: { EXPO_PUBLIC_ANKH_RUNTIME_HOST_URL: 'https://host.example' } },
      request: REQUEST,
      serializeUploadAssetInputAsync: (input: unknown) => Promise.resolve(input),
      window: { location: { origin: 'https://host.example' } },
    },
  ) as Promise<unknown>;
}

test('exposes only a host code declared for the response status', async () => {
  const resolveAsync = (code: string, status: number) =>
    resolveLocalOperationResultAsync(
      OPERATION,
      Response.json({ error: { code, message: 'secret' }, token: 'secret' }, { status }),
      { diagnostics: [], ok: false },
    );

  expect(await resolveAsync('past_local_time', 400)).toEqual(REJECTED);
  expect(await resolveAsync('unknown_code', 400)).toEqual({ diagnostics: [], ok: false });
  expect(await resolveAsync('past_local_time', 401)).toEqual({ diagnostics: [], ok: false });
});

const TRANSPORTS = [
  ['local', executeLocalAsync],
  ['generated authenticated', executeGeneratedAsync],
] as const;

for (const [name, executeAsync] of TRANSPORTS) {
  test(`${name} transport forwards only a declared code without host details`, async () => {
    const result = await executeAsync(OPERATION, () =>
      Response.json(
        { error: { code: 'past_local_time', message: 'secret', stack: 'secret' }, token: 'secret' },
        { status: 400 },
      ),
    );

    expect(result).toEqual(REJECTED);
  });

  test(`${name} transport follows the declared code path`, async () => {
    const operation: DataOperationConfig = {
      ...OPERATION,
      validationError: { codePath: 'reason', codes: ['past_local_time'] },
    };
    const result = await executeAsync(operation, () =>
      Response.json({ reason: 'past_local_time' }, { status: 400 }),
    );

    expect(result).toEqual(REJECTED);
  });

  test(`${name} transport leaves the success response unchanged`, async () => {
    const result = await executeAsync(OPERATION, () =>
      Response.json({ error: { code: 'past_local_time' } }),
    );

    expect(result).toEqual({
      data: { error: { code: 'past_local_time' } },
      diagnostics: [],
      ok: true,
    });
  });

  test(`${name} transport keeps the generic failure for unapproved responses`, async () => {
    const declared = () => Response.json({ error: { code: 'past_local_time' } }, { status: 400 });
    const cases: readonly [DataOperationConfig, () => Response][] = [
      [{ ...OPERATION, validationError: undefined }, declared],
      [
        { ...OPERATION, validationError: { codePath: 'code', codes: ['past_local_time'] } },
        declared,
      ],
      [
        { ...OPERATION, validationError: { codePath: 'error.code.length', codes: ['15'] } },
        declared,
      ],
      [OPERATION, () => Response.json({ error: { code: 'unknown_code' } }, { status: 400 })],
      [OPERATION, () => Response.json({ error: { code: 'Not A Safe Code' } }, { status: 400 })],
      [OPERATION, () => Response.json({ error: 'past_local_time' }, { status: 400 })],
      [OPERATION, () => new Response('not json', { status: 400 })],
      [OPERATION, () => Response.json({ error: { code: 'past_local_time' } }, { status: 401 })],
      [OPERATION, () => Response.json({ error: { code: 'past_local_time' } }, { status: 500 })],
      [
        OPERATION,
        () => {
          throw new Error('secret network failure');
        },
      ],
    ];

    for (const [operation, respond] of cases) {
      expect(await executeAsync(operation, respond)).toEqual(UNAVAILABLE);
    }
  });
}

const CONFLICT_OPERATION: DataOperationConfig = {
  ...OPERATION,
  conflictError: { codePath: 'conflict.code', codes: ['record_in_use', 'Not A Safe Code'] },
};

for (const [name, executeAsync] of TRANSPORTS) {
  test(`${name} transport forwards only a declared conflict code of an HTTP 409 response`, async () => {
    const result = await executeAsync(CONFLICT_OPERATION, () =>
      Response.json(
        { conflict: { code: 'record_in_use', message: 'secret' }, token: 'secret' },
        { status: 409 },
      ),
    );

    expect(result).toEqual({
      diagnostics: [
        { code: 'record_in_use', message: 'The API operation was rejected.', severity: 'error' },
      ],
      ok: false,
    });
  });

  test(`${name} transport keeps the generic failure for unapproved conflicts`, async () => {
    const respond =
      (body: unknown, status = 409) =>
      () =>
        Response.json(body, { status });
    const declared = respond({ conflict: { code: 'record_in_use' } });
    const cases: readonly [DataOperationConfig, () => Response][] = [
      [OPERATION, declared],
      [CONFLICT_OPERATION, respond({ conflict: { code: 'record_in_use' } }, 400)],
      [CONFLICT_OPERATION, respond({ error: { code: 'past_local_time' } })],
      [CONFLICT_OPERATION, respond({ conflict: { code: 'unknown_code' } })],
      [CONFLICT_OPERATION, respond({ conflict: { code: 'Not A Safe Code' } })],
      [CONFLICT_OPERATION, respond({ conflict: 'record_in_use' })],
      [CONFLICT_OPERATION, () => new Response('not json', { status: 409 })],
      [CONFLICT_OPERATION, respond({ conflict: { code: 'record_in_use' } }, 500)],
    ];

    for (const [operation, response] of cases) {
      expect(await executeAsync(operation, response)).toEqual(UNAVAILABLE);
    }
  });
}
