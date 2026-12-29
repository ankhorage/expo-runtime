import type { NavigatorNode } from '@ankhorage/contracts';

/*** Collect every manifest screen identity Navigator can render or reference. */
export function collectNavigatorScreenIds(navigator: NavigatorNode): readonly string[] {
  return Array.from(collectNavigatorScreenIdSet(navigator)).sort();
}

/*** Traverse nested routes and native accessories without collecting Authoring paths. */
function collectNavigatorScreenIdSet(navigator: NavigatorNode): ReadonlySet<string> {
  const screenIds = new Set<string>();
  for (const route of navigator.routes) {
    if (route.screenId !== undefined) screenIds.add(route.screenId);
    if (route.navigator !== undefined) {
      for (const screenId of collectNavigatorScreenIdSet(route.navigator)) screenIds.add(screenId);
    }
  }
  if (navigator.type === 'split-view') {
    screenIds.add(navigator.columns.primary.screenId);
    if (navigator.columns.supplementary !== undefined) {
      screenIds.add(navigator.columns.supplementary.screenId);
    }
    if (navigator.inspector !== undefined) screenIds.add(navigator.inspector.screenId);
  }
  if (navigator.type === 'tabs' && navigator.implementation === 'native') {
    if (navigator.bottomAccessory !== undefined) screenIds.add(navigator.bottomAccessory.screenId);
  }
  return screenIds;
}
