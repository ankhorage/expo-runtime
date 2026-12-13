import { expect, test } from 'bun:test';

import type { NavigatorNode } from '@ankhorage/contracts';

import {
  parseExpoRuntimeRouteParams,
  resolveExpoRuntimeRouteContext,
} from './resolveExpoRuntimeRouteContext';

const NAVIGATOR: NavigatorNode = {
  type: 'stack',
  routes: [
    { name: 'list', path: '/', screenId: 'list' },
    { name: 'detail', path: '/projects/[id]', screenId: 'detail' },
    { name: 'new', path: '/projects/new', screenId: 'new' },
  ],
};

test('maps the observed pathname to the stable route name and safe params', () => {
  expect(
    resolveExpoRuntimeRouteContext(NAVIGATOR, {
      pathname: '/projects/42',
      params: { id: '42', skip: undefined },
    }),
  ).toEqual({ route: 'detail', path: '/projects/42', params: { id: '42' } });
  expect(resolveExpoRuntimeRouteContext(NAVIGATOR, { pathname: '/', params: {} }).route).toBe(
    'list',
  );
});

test('prefers the more specific static route and reports unknown paths as null', () => {
  expect(
    resolveExpoRuntimeRouteContext(NAVIGATOR, { pathname: '/projects/new', params: {} }).route,
  ).toBe('new');
  expect(
    resolveExpoRuntimeRouteContext(NAVIGATOR, { pathname: '/elsewhere', params: {} }).route,
  ).toBeNull();
});

test('restores only string and string-list router parameters from their stable key', () => {
  expect(
    parseExpoRuntimeRouteParams(JSON.stringify({ id: 'a', tags: ['x', 'y'], bad: 1, none: null })),
  ).toEqual({ id: 'a', tags: ['x', 'y'] });
  expect(parseExpoRuntimeRouteParams('[]')).toEqual({});
});
