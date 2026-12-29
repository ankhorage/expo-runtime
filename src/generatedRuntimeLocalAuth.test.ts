import { expect, test } from 'bun:test';
import { runInNewContext } from 'node:vm';

import { createGeneratedRuntimeAuthenticatedOperationSource } from './generatedRuntimeAuthenticatedOperationSource';

test('reads the current Supabase session for each local internal request', async () => {
  const source = createGeneratedRuntimeAuthenticatedOperationSource('supabase', true);
  expect(source).toContain(
    'createLocalRuntimeOperationTransport : createAuthenticatedInternalRuntimeOperationTransport',
  );
  expect(source).not.toContain('__LOCAL_INTERNAL_TRANSPORT_ENABLED__');
  const declaration = source.slice(
    source.indexOf('/** Execute declared internal operations'),
    source.indexOf('/** Send one declared operation'),
  );
  const sent: string[] = [];
  const runtime = runInNewContext(
    `${new Bun.Transpiler({ loader: 'ts' }).transformSync(declaration)}\ncreateAuthenticatedRuntimeOperationTransport`,
    {
      createUnavailableRuntimeOperationTransport: () => () => Promise.resolve({ ok: false }),
      manifest: { infra: { apis: { studio: { origin: 'internal' } } } },
      process: { env: { EXPO_PUBLIC_ANKH_LOCAL_RUNTIME_HOST_URL: 'http://127.0.0.1:3333' } },
      resolveAuthenticatedRuntimeOperationHost: () => 'https://broker.example',
      sendAuthenticatedRuntimeOperationAsync: (_request: unknown, token: string, host: string) => {
        sent.push(`${token}@${host}`);
        return Promise.resolve({ ok: true });
      },
    },
  ) as (auth: {
    getSession: () => Promise<unknown>;
  }) => (request: unknown) => Promise<{ ok: boolean }>;
  const tokens = ['first', 'second', undefined];
  const transport = runtime({
    getSession: () => {
      const accessToken = tokens.shift();
      return Promise.resolve({ ok: true, data: accessToken ? { accessToken } : undefined });
    },
  });
  const request = {
    apiId: 'studio',
    endpointId: 'projects',
    operationId: 'openProject',
    input: {},
  };

  expect((await transport(request)).ok).toBe(true);
  expect((await transport(request)).ok).toBe(true);
  expect((await transport(request)).ok).toBe(false);
  expect(sent).toEqual(['first@http://127.0.0.1:3333', 'second@http://127.0.0.1:3333']);
});
