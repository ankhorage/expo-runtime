import { expect, test } from 'bun:test';

import type { ApiDefinitionRegistry } from '@ankhorage/contracts';

import { createLocalRuntimeOperationTransport } from './localOperationTransport';

const MEDIA_APIS: ApiDefinitionRegistry = {
  social: {
    basePath: '/api/social',
    endpoints: {
      media: {
        id: 'media',
        kind: 'http',
        operations: {
          upload: {
            id: 'upload',
            intent: 'create',
            method: 'POST',
            path: '/media',
            protocol: 'http',
            request: { schema: { type: 'object' } },
          },
        },
      },
    },
    id: 'social',
    origin: 'internal',
    protocol: 'rest',
  },
};

test('delivers serialized uploads and private media through a declared authenticated operation', async () => {
  let request: Request | undefined;
  const transport = createLocalRuntimeOperationTransport({
    apis: MEDIA_APIS,
    bearerToken: 'development-token',
    fetch: (input, init) => {
      request = new Request(input, init);
      return Promise.resolve(
        new Response(new Uint8Array([137, 80, 78, 71]), {
          headers: { 'content-type': 'image/png' },
        }),
      );
    },
    host: 'http://127.0.0.1:3333',
    readNativeBytes: () => Promise.resolve(new Uint8Array([137, 80, 78, 71])),
  });
  const result = await transport({
    apiId: 'social',
    endpointId: 'media',
    operationId: 'upload',
    input: {
      contentType: 'image/png',
      fileName: 'avatar.png',
      kind: 'local',
      uri: 'file:///cache/avatar.png',
    },
  });
  expect(request?.headers.get('authorization')).toBe('Bearer development-token');
  expect(await request?.text()).toBe(
    '{"contentType":"image/png","name":"avatar.png","base64":"iVBORw=="}',
  );
  expect(result.ok).toBe(true);
  if (
    !result.ok ||
    typeof result.data !== 'object' ||
    result.data === null ||
    !('url' in result.data)
  )
    throw new Error('Expected an Image-compatible private media URL.');
  expect(result.data.url).toMatch(/^blob:/u);
  URL.revokeObjectURL(result.data.url as string);
});
