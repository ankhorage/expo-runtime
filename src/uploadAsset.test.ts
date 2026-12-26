import { expect, test } from 'bun:test';

import { readAuthenticatedMediaResponseAsync, serializeUploadAssetInputAsync } from './uploadAsset';

test('serializes bounded native local upload bytes for the existing authenticated transport', async () => {
  const input = await serializeUploadAssetInputAsync(
    {
      asset: {
        contentType: 'image/png',
        fileName: 'avatar.png',
        kind: 'local',
        uri: 'file:///cache/avatar.png',
      },
    },
    {
      readNativeBytes: (uri) =>
        Promise.resolve(uri === 'file:///cache/avatar.png' ? new Uint8Array([0, 1, 2]) : null),
    },
  );

  expect(input).toEqual({
    asset: { base64: 'AAEC', contentType: 'image/png', name: 'avatar.png' },
  });
});

test('rejects actual local bytes above the upload ceiling before base64 encoding', async () => {
  const input = await serializeUploadAssetInputAsync(
    { kind: 'local', sizeBytes: 1, uri: 'file:///cache/avatar.png' },
    {
      maximumByteLength: 2,
      readNativeBytes: () => Promise.resolve(new Uint8Array([0, 1, 2])),
    },
  );

  expect(input).toBeUndefined();
});

test('reads browser object URLs as Blobs without retaining their URI in serialized input', async () => {
  const input = await serializeUploadAssetInputAsync(
    { kind: 'local', uri: 'blob:https://app.example/transient' },
    {
      fetch: (uri) => {
        expect(uri).toBe('blob:https://app.example/transient');
        return Promise.resolve(new Response(new Uint8Array([3, 4, 5])));
      },
    },
  );

  expect(input).toEqual({ base64: 'AwQF' });
});

test('does not fetch remote, data, or stored upload assets', async () => {
  let fetchCalls = 0;
  const fetch = () => {
    fetchCalls += 1;
    return Promise.resolve(new Response(new Uint8Array([1])));
  };

  const input = await serializeUploadAssetInputAsync(
    {
      data: { kind: 'local', uri: 'data:image/png;base64,AA==' },
      remote: { kind: 'url', url: 'https://untrusted.example/image.png' },
      stored: { bucket: 'private', kind: 'storage', path: 'image.png' },
    },
    { fetch },
  );

  expect(input).toBeUndefined();
  expect(fetchCalls).toBe(0);
});

test('keeps URL and storage variants for server-side validation without resolving them', async () => {
  const input = await serializeUploadAssetInputAsync({
    remote: { kind: 'url', url: 'https://untrusted.example/image.png' },
    stored: { bucket: 'private', kind: 'storage', path: 'image.png' },
  });

  expect(input).toEqual({
    remote: { kind: 'url', url: 'https://untrusted.example/image.png' },
    stored: { bucket: 'private', kind: 'storage', path: 'image.png' },
  });
});

test('returns JSON operation data unchanged', async () => {
  expect(await readAuthenticatedMediaResponseAsync(Response.json({ mediaId: 'avatar-1' }))).toEqual(
    {
      mediaId: 'avatar-1',
    },
  );
});

test('creates a browser-local object URL for authenticated private media', async () => {
  const value = await readAuthenticatedMediaResponseAsync(
    new Response(new Uint8Array([137, 80, 78, 71]), {
      headers: { 'content-type': 'image/png' },
    }),
  );

  const objectUrl = readObjectUrl(value);
  expect(objectUrl).toMatch(/^blob:/u);
  URL.revokeObjectURL(objectUrl);
});

test('preserves a safe CSV filename from an authenticated binary response', async () => {
  const value = await readAuthenticatedMediaResponseAsync(
    new Response('id,name\n1,Uwm\n', {
      headers: {
        'content-disposition': 'attachment; filename="uwm-science-export.csv"',
        'content-type': 'text/csv',
      },
    }),
  );

  expect(readFileName(value)).toBe('uwm-science-export.csv');
  URL.revokeObjectURL(readObjectUrl(value));
});

test('prefers a UTF-8 XLSX filename from an authenticated binary response', async () => {
  const value = await readAuthenticatedMediaResponseAsync(
    new Response(new Uint8Array([80, 75, 3, 4]), {
      headers: {
        'content-disposition':
          "attachment; filename=ignored.xlsx; filename*=UTF-8''UWM%20Export.xlsx",
        'content-type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      },
    }),
  );

  expect(readFileName(value)).toBe('UWM Export.xlsx');
  URL.revokeObjectURL(readObjectUrl(value));
});

test('omits missing, malformed, and unsafe authenticated response filenames', async () => {
  const responses = [
    new Response(new Uint8Array([1]), { headers: { 'content-type': 'image/png' } }),
    new Response(new Uint8Array([1]), {
      headers: {
        'content-disposition': "attachment; filename*=UTF-8''%ZZ",
        'content-type': 'image/png',
      },
    }),
    new Response(new Uint8Array([1]), {
      headers: {
        'content-disposition': 'attachment; filename="../credentials.csv"',
        'content-type': 'image/png',
      },
    }),
  ];

  for (const response of responses) {
    const value = await readAuthenticatedMediaResponseAsync(response);
    expect(readFileName(value)).toBeUndefined();
    URL.revokeObjectURL(readObjectUrl(value));
  }
});

function readObjectUrl(value: unknown): string {
  if (
    typeof value !== 'object' ||
    value === null ||
    !('url' in value) ||
    typeof value.url !== 'string'
  ) {
    throw new Error('Expected an authenticated media object URL.');
  }
  return value.url;
}

function readFileName(value: unknown): string | undefined {
  if (typeof value !== 'object' || value === null || !('fileName' in value)) return undefined;
  return typeof value.fileName === 'string' ? value.fileName : undefined;
}
