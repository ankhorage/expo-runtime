import type { NavigatorNode } from '@ankhorage/contracts';

import type { ExpoRuntimeDeclaredRoute } from '../../types/expoRuntimeRoute';

/*** Flatten every declared route that has a canonical public path, preserving manifest order. */
export function collectExpoRuntimeRoutes(
  navigator: NavigatorNode,
): readonly ExpoRuntimeDeclaredRoute[] {
  return navigator.routes.flatMap((route) => [
    ...(route.path === undefined ? [] : [{ name: route.name, path: route.path }]),
    ...(route.navigator === undefined ? [] : collectExpoRuntimeRoutes(route.navigator)),
  ]);
}
