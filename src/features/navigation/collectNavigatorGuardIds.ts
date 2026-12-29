import type { NavigatorNode } from '@ankhorage/contracts';

/*** Collect guard identities throughout the manifest Navigator tree. */
export function collectNavigatorGuardIds(navigator: NavigatorNode): readonly string[] {
  return Array.from(
    new Set(
      navigator.routes.flatMap((route) => [
        ...(route.guards ?? []),
        ...(route.navigator === undefined ? [] : collectNavigatorGuardIds(route.navigator)),
      ]),
    ),
  ).sort();
}
