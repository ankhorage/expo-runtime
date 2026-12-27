import { expect, test } from 'bun:test';

import type { ApiDefinitionRegistry, DataOperationConfig } from '@ankhorage/contracts';
import { createRuntimeApiCapabilityExecutor } from '@ankhorage/runtime';

import {
  createAuthenticatedInternalRuntimeOperationInvalidationSource,
  createLocalRuntimeOperationInvalidationSource,
  type ExpoRuntimeStreamingFetch,
} from './localOperationTransport';

const READ = 'projects.social.publications.calendar.list';

const apis: ApiDefinitionRegistry = {
  'social-manager': {
    basePath: '/social',
    endpoints: {
      publications: {
        id: 'publications',
        operations: {
          [READ]: operation(READ, 'read'),
          publish: operation('publish', 'create'),
          undeclared: operation('undeclared', 'read'),
        },
        path: '/publications',
      },
    },
    handlers: {
      [READ]: { capability: 'projects.calendar', operationId: READ },
      publish: { capability: 'projects.publish', operationId: 'publish' },
      missing: { capability: 'projects.missing', operationId: 'missing' },
    },
    id: 'social-manager',
    origin: 'internal',
    protocol: 'rest',
  },
};

const target = { apiId: 'social-manager', operationId: 'workspace updates' };

test('emits declared read owner capabilities as resolvable Runtime operation identifiers', async () => {
  const server = createStreamServer();
  const received: string[][] = [];
  const source = createAuthenticatedSource(server.fetch, () => 'token-1');
  const dispose = source.subscribe(({ capabilities }) => received.push([...capabilities]));
  await settle();
  received.length = 0;

  server.send(frame(['projects.publish', 'projects.missing', 'unknown', READ]));
  server.send(frame(['projects.calendar', 'projects.publish']));
  await settle();
  dispose();

  expect(received).toEqual([[`api.social-manager.${READ}`]]);
  const requested: string[] = [];
  const execute = createRuntimeApiCapabilityExecutor({
    apis,
    operationTransport: ({ operationId }) => {
      requested.push(operationId);
      return Promise.resolve({ data: null, ok: true });
    },
  });
  await execute({ capability: received[0]?.[0] ?? '' } as Parameters<typeof execute>[0]);
  expect(requested).toEqual([READ]);
});

test('keeps the token in the header and ignores non-canonical frames', async () => {
  const server = createStreamServer();
  const received: unknown[] = [];
  const dispose = createAuthenticatedSource(server.fetch, () => 'token-1').subscribe((value) =>
    received.push(value),
  );
  await settle();
  received.length = 0;

  server.send(': keep-alive\n\ndata: {"capabilities":["projects.calendar"]}\n\n');
  server.send('event: message\ndata: {"capabilities":["projects.calendar"]}\n\n');
  server.send('event: invalidation\ndata: {"capabilities":["projects.calendar"],"rows":[]}\n\n');
  server.send('event: invalidation\ndata: {"capabilities":"projects.calendar"}\n\n');
  server.send('event: invalidation\ndata: not-json\n\n');
  await settle();
  expect(received).toEqual([]);

  const split = frame(['projects.calendar']).replaceAll('\n', '\r\n');
  server.send(split.slice(0, split.indexOf('\r') + 1));
  server.send(split.slice(split.indexOf('\r') + 1));
  await settle();
  dispose();

  expect(received).toHaveLength(1);
  expect(server.requests[0]).toMatchObject({
    headers: { accept: 'text/event-stream', authorization: 'Bearer token-1' },
    url: 'https://host.example/social/subscriptions/workspace%20updates',
  });
});

test('shares one stream and aborts it on teardown', async () => {
  const server = createStreamServer();
  const source = createAuthenticatedSource(server.fetch, () => 'token-1');
  const listener = () => undefined;
  const first = source.subscribe(listener);
  const second = source.subscribe(listener);
  await settle();

  first();
  first();
  expect(server.requests.map(({ signal }) => signal.aborted)).toEqual([false]);
  second();
  expect(server.requests.map(({ signal }) => signal.aborted)).toEqual([true]);
});

test('reconnects with the current credential and stays closed after sign-out', async () => {
  const server = createStreamServer();
  const session: { token: string | undefined } = { token: 'token-1' };
  const source = createAuthenticatedSource(server.fetch, () => session.token);
  const dispose = source.subscribe(() => undefined);
  await settle();

  session.token = 'token-2';
  source.restart();
  await settle();
  session.token = undefined;
  source.restart();
  await settle();
  dispose();

  expect(server.requests.map(({ headers }) => headers.authorization)).toEqual([
    'Bearer token-1',
    'Bearer token-2',
  ]);
  expect(server.requests.every(({ signal }) => signal.aborted)).toBe(true);
});

test('invalidates the declared reads once for each accepted connection', async () => {
  const server = createStreamServer();
  const received: string[][] = [];
  const source = createAuthenticatedSource(server.fetch, () => 'token-1');
  const dispose = source.subscribe(({ capabilities }) => received.push([...capabilities]));
  await settle();
  expect(received).toEqual([[`api.social-manager.${READ}`]]);

  server.close();
  await Bun.sleep(1_100);
  expect(server.requests).toHaveLength(2);
  expect(received).toEqual([[`api.social-manager.${READ}`], [`api.social-manager.${READ}`]]);

  source.restart();
  await settle();
  dispose();
  expect(received).toHaveLength(3);
});

test('invalidates nothing when a connection is rejected or disposed before it opens', async () => {
  const received: unknown[] = [];
  const rejected = createAuthenticatedSource(
    () => Promise.resolve(new Response('forbidden', { status: 403 })),
    () => 'token-1',
  ).subscribe((value) => received.push(value));
  const server = createStreamServer();
  createAuthenticatedSource(server.fetch, () => 'token-1').subscribe((value) =>
    received.push(value),
  )();
  await settle();
  rejected();

  expect(received).toEqual([]);
});

test('fails closed without a declared internal API or a trusted host', async () => {
  const server = createStreamServer();
  const options = { apis, fetch: server.fetch, readBearerTokenAsync: () => Promise.resolve('t') };
  createAuthenticatedInternalRuntimeOperationInvalidationSource({
    ...options,
    host: 'https://host.example',
    target: { ...target, apiId: 'other' },
  }).subscribe(() => undefined);
  createAuthenticatedInternalRuntimeOperationInvalidationSource({
    ...options,
    host: 'https://user:secret@host.example',
    target,
  }).subscribe(() => undefined);
  createLocalRuntimeOperationInvalidationSource({
    apis,
    fetch: server.fetch,
    host: 'https://host.example',
    target,
  }).subscribe(() => undefined);
  await settle();

  expect(server.requests).toEqual([]);
});

test('opens the local stream at the loopback host without requiring a credential', async () => {
  const server = createStreamServer();
  const dispose = createLocalRuntimeOperationInvalidationSource({
    apis,
    fetch: server.fetch,
    host: 'http://127.0.0.1:3333',
    target,
  }).subscribe(() => undefined);
  await settle();
  dispose();

  expect(server.requests[0]?.headers).toEqual({ accept: 'text/event-stream' });
});

/*** Build one declared HTTP operation. */
function operation(id: string, intent: DataOperationConfig['intent']): DataOperationConfig {
  return { id, intent, protocol: 'http' };
}

/*** Create the authenticated source for the declared test subscription. */
function createAuthenticatedSource(
  fetch: ExpoRuntimeStreamingFetch,
  readToken: () => string | undefined,
) {
  return createAuthenticatedInternalRuntimeOperationInvalidationSource({
    apis,
    fetch,
    host: 'https://host.example',
    readBearerTokenAsync: () => Promise.resolve(readToken()),
    target,
  });
}

/*** Record subscription requests and push raw chunks into the latest open stream. */
function createStreamServer() {
  const requests: (Parameters<ExpoRuntimeStreamingFetch>[1] & { url: string })[] = [];
  const controllers: ReadableStreamDefaultController<Uint8Array>[] = [];
  const fetch: ExpoRuntimeStreamingFetch = (url, init) => {
    requests.push({ ...init, url });
    const body = new ReadableStream<Uint8Array>({
      start: (controller) => {
        controllers.push(controller);
        init.signal.addEventListener('abort', () => controller.error(new Error('aborted')));
      },
    });
    return Promise.resolve(
      new Response(body, { headers: { 'content-type': 'text/event-stream; charset=utf-8' } }),
    );
  };
  return {
    fetch,
    requests,
    send: (chunk: string) => controllers.at(-1)?.enqueue(new TextEncoder().encode(chunk)),
    close: () => controllers.at(-1)?.close(),
  };
}

/*** Render the server's canonical invalidation framing. */
function frame(capabilities: readonly string[]): string {
  return `event: invalidation\ndata: ${JSON.stringify({ capabilities })}\n\n`;
}

/*** Let pending stream reads and listener deliveries run. */
function settle(): Promise<void> {
  return Bun.sleep(5);
}
