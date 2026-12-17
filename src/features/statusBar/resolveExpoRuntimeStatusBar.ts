import type { AppManifest, RouteDefinition, StatusBarSpec } from '@ankhorage/contracts';

import type {
  ExpoRuntimeStatusBarContext,
  ExpoRuntimeStatusBarState,
} from '../../types/expoRuntimeStatusBar';

type StatusBarManifest = Pick<AppManifest, 'navigator' | 'screens'> &
  Partial<Pick<AppManifest, 'activeThemeMode' | 'statusBar'>>;

/*** Resolve the native status bar for the active route: app defaults, overridden field by field by the screen, with `auto` following the effective light or dark theme. */
export function resolveExpoRuntimeStatusBar(
  manifest: StatusBarManifest,
  context: ExpoRuntimeStatusBarContext,
): ExpoRuntimeStatusBarState {
  const screen = findScreenStatusBar(manifest, context.route);
  const style = screen?.style ?? manifest.statusBar?.style ?? 'auto';
  return {
    hidden: screen?.hidden ?? manifest.statusBar?.hidden ?? false,
    style: style === 'auto' ? resolveAutoStyle(manifest, context) : style,
  };
}

/*** Light status bar content is needed on a dark theme and dark content on a light one. */
function resolveAutoStyle(
  manifest: StatusBarManifest,
  context: ExpoRuntimeStatusBarContext,
): 'dark' | 'light' {
  const themeMode = manifest.activeThemeMode ?? context.systemColorScheme ?? 'light';
  return themeMode === 'dark' ? 'light' : 'dark';
}

/*** Read the status bar override of the screen declared by the active route, if any. */
function findScreenStatusBar(
  manifest: StatusBarManifest,
  route: null | string,
): StatusBarSpec | undefined {
  const screenId = route === null ? undefined : findRouteScreenId(manifest.navigator.routes, route);
  return Object.values(manifest.screens).find((screen) => screen.id === screenId)?.statusBar;
}

/*** Depth-first search for the screen declared by the named route in nested navigators. */
function findRouteScreenId(
  routes: readonly RouteDefinition[],
  routeName: string,
): string | undefined {
  for (const route of routes) {
    if (route.name === routeName && route.screenId !== undefined) return route.screenId;
    const nested =
      route.navigator === undefined
        ? undefined
        : findRouteScreenId(route.navigator.routes, routeName);
    if (nested !== undefined) return nested;
  }
  return undefined;
}
