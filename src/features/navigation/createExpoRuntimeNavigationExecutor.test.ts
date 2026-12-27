import { expect, test } from 'bun:test';

import type { NavigatorNode } from '@ankhorage/contracts';
import type {
  RuntimeCapabilityExecutionArgs,
  RuntimeCapabilityExecutionResult,
} from '@ankhorage/runtime';

import { createExpoRuntimeNavigationExecutor } from './createExpoRuntimeNavigationExecutor';
import { createExpoRuntimeRouterAdapter } from './createExpoRuntimeRouterAdapter';

const NAVIGATOR: NavigatorNode = {
  type: 'stack',
  routes: [
    { name: 'list', path: '/', screenId: 'list' },
    { name: 'detail', path: '/projects/[id]', screenId: 'detail' },
  ],
};

/*** Create an executor with recording router and fallback doubles. */
function setup(canGoBack = false) {
  let backCalls = 0;
  const navigations: unknown[] = [];
  const replacements: unknown[] = [];
  const delegated: string[] = [];
  const execute = createExpoRuntimeNavigationExecutor({
    navigator: NAVIGATOR,
    router: {
      back: () => {
        backCalls += 1;
      },
      canGoBack: () => canGoBack,
      navigate: (target) => void navigations.push(target),
      replace: (target) => void replacements.push(target),
    },
    fallback: (args: RuntimeCapabilityExecutionArgs): Promise<RuntimeCapabilityExecutionResult> => {
      delegated.push(args.capability);
      return Promise.resolve({ ok: true, data: 'delegated' });
    },
  });
  return { backCalls: () => backCalls, delegated, execute, navigations, replacements };
}

test('navigates once on the injected router, resolving dynamic params and keeping the rest as query', async () => {
  const { execute, navigations } = setup();
  const result = await execute({
    capability: 'navigator.navigate',
    input: { route: 'detail', params: { id: 7, tab: 'info' } },
  });
  expect(result.ok).toBe(true);
  expect(navigations).toEqual([{ pathname: '/projects/7', params: { tab: 'info' } }]);
});

test('accepts a declared public path and navigates back to the list route', async () => {
  const { execute, navigations } = setup();
  await execute({ capability: 'navigator.navigate', input: { route: '/' } });
  expect(navigations).toEqual([{ pathname: '/', params: {} }]);
});

test('rejects undeclared routes and unsafe params without invoking the router', async () => {
  const { execute, navigations } = setup();
  const unknown = await execute({ capability: 'navigator.navigate', input: { route: 'missing' } });
  const unsafe = await execute({
    capability: 'navigator.navigate',
    input: { route: 'detail', params: { id: { nested: true } } },
  });
  expect(unknown.ok).toBe(false);
  expect(unsafe.ok).toBe(false);
  expect(navigations).toEqual([]);
});

test('delegates API and other capabilities to the fallback without navigating', async () => {
  const { delegated, execute, navigations } = setup();
  await execute({ capability: 'api.studio.projects.openProject' });
  expect(delegated).toEqual(['api.studio.projects.openProject']);
  expect(navigations).toEqual([]);
});

test('goes back once and ignores a fallback when navigation history exists', async () => {
  const { backCalls, execute, replacements } = setup(true);

  const result = await execute({
    capability: 'navigator.back',
    input: { fallback: { route: 'detail', params: { id: 7 } } },
  });

  expect(result).toEqual({ ok: true, data: null });
  expect(backCalls()).toBe(1);
  expect(replacements).toEqual([]);
});

test('replaces with a resolved fallback when navigation history does not exist', async () => {
  const { backCalls, execute, replacements } = setup();

  const result = await execute({
    capability: 'navigator.back',
    input: { fallback: { route: 'detail', params: { id: 7, tab: 'info' } } },
  });

  expect(result).toEqual({ ok: true, data: null });
  expect(backCalls()).toBe(0);
  expect(replacements).toEqual([{ pathname: '/projects/7', params: { tab: 'info' } }]);
});

test('does nothing without history or a fallback and rejects unsafe fallback params', async () => {
  const { execute, replacements } = setup();

  expect(await execute({ capability: 'navigator.back' })).toEqual({ ok: true, data: null });
  const invalid = await execute({
    capability: 'navigator.back',
    input: { fallback: { route: 'missing', params: { nested: { value: true } } } },
  });

  expect(invalid.ok).toBe(false);
  expect(replacements).toEqual([]);
});

test('reports a router failure as a diagnostic', async () => {
  const execute = createExpoRuntimeNavigationExecutor({
    navigator: NAVIGATOR,
    router: {
      navigate: () => {
        throw new Error('boom');
      },
    },
    fallback: () => Promise.resolve({ ok: true, data: null }),
  });
  const result = await execute({ capability: 'navigator.navigate', input: { route: 'list' } });
  expect(result).toEqual({
    ok: false,
    diagnostics: [{ code: 'adapter-error', message: 'boom', severity: 'error' }],
  });
});

test('adapts a generated typed host router while preserving resolved dynamic paths', () => {
  let backCalls = 0;
  const navigations: unknown[] = [];
  const host = {
    back: () => {
      backCalls += 1;
    },
    canGoBack: () => true,
    navigate: (target: { readonly params: object; readonly pathname: `/projects/${string}` }) =>
      void navigations.push(target),
    replace: (target: { readonly params: object; readonly pathname: `/projects/${string}` }) =>
      void navigations.push(target),
  };
  const router = createExpoRuntimeRouterAdapter(host);

  expect(router.canGoBack()).toBe(true);
  router.back();
  router.navigate({ pathname: '/projects/7', params: { tab: 'info' } });
  router.replace({ pathname: '/projects/8', params: { tab: 'activity' } });

  expect(backCalls).toBe(1);
  expect(navigations).toEqual([
    { pathname: '/projects/7', params: { tab: 'info' } },
    { pathname: '/projects/8', params: { tab: 'activity' } },
  ]);
});
