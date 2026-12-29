import { expect, test } from 'bun:test';

import type { AppManifest } from '@ankhorage/contracts';

import { createGeneratedRuntimeAuthGuardFragments } from './createGeneratedRuntimeAuthGuardFragments';

const GUARDED: AppManifest['navigator'] = {
  type: 'stack',
  routes: [
    { name: 'sign-in', screenId: 'sign-in' },
    { name: 'workspace', guards: ['authenticated'], screenId: 'workspace' },
  ],
};

test('a guarded navigator holds its content and names the sign-in routes', () => {
  expect(
    createGeneratedRuntimeAuthGuardFragments({ navigator: GUARDED }, true, 'production'),
  ).toEqual({
    children: '{guardPending ? null : children}',
    hook: 'const { pending: guardPending, revision: guardRevision } = useRuntimeAuthGuard("/sign-in", "/");',
  });
});

test('unguarded and unauthenticated applications never hold their content', () => {
  const navigator: AppManifest['navigator'] = {
    type: 'stack',
    routes: [{ name: 'index', screenId: 'home' }],
  };

  expect(createGeneratedRuntimeAuthGuardFragments({ navigator }, true, 'production')).toEqual({
    children: '{children}',
    hook: 'const { revision: guardRevision } = useRuntimeAuthGuard();',
  });
  expect(
    createGeneratedRuntimeAuthGuardFragments({ navigator: GUARDED }, false, 'production').children,
  ).toBe('{children}');
});
