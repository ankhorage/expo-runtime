import type { NavigatorNode } from '@ankhorage/contracts';

import type {
  ExpoRuntimeDeclaredRoute,
  ExpoRuntimeRouteContext,
  ExpoRuntimeRouteSnapshot,
} from '../../types/expoRuntimeRoute';

import { collectExpoRuntimeRoutes } from './collectExpoRuntimeRoutes';

/*** Project the observed Expo Router location onto the manifest's stable route identity and safe parameters. */
export function resolveExpoRuntimeRouteContext(
  navigator: NavigatorNode,
  snapshot: ExpoRuntimeRouteSnapshot,
): ExpoRuntimeRouteContext {
  const segments = toSegments(snapshot.pathname);
  const [match] = collectExpoRuntimeRoutes(navigator)
    .map((route) => ({ route, score: scoreRouteMatch(route, segments) }))
    .filter((candidate) => candidate.score >= 0)
    .sort((left, right) => right.score - left.score);
  return {
    route: match?.route.name ?? null,
    path: snapshot.pathname,
    params: Object.fromEntries(
      Object.entries(snapshot.params).flatMap(([key, value]) =>
        value === undefined ? [] : [[key, value]],
      ),
    ),
  };
}

/*** Split a public path into non-empty segments. */
function toSegments(path: string): readonly string[] {
  return path.split('/').filter((segment) => segment.length > 0);
}

/*** Return -1 for no match, otherwise the number of static segments so specific routes win. */
function scoreRouteMatch(route: ExpoRuntimeDeclaredRoute, actual: readonly string[]): number {
  const declared = toSegments(route.path);
  const catchAllIndex = declared.findIndex((segment) => /^\[\.\.\..+\]$/u.test(segment));
  const fixed = catchAllIndex < 0 ? declared : declared.slice(0, catchAllIndex);
  if (catchAllIndex < 0 ? declared.length !== actual.length : actual.length <= fixed.length) {
    return -1;
  }
  return fixed.reduce<number>((score, segment, index) => {
    if (score < 0) return score;
    if (/^\[.+\]$/u.test(segment)) return score;
    return segment === actual.at(index) ? score + 1 : -1;
  }, 0);
}

/*** Restore the router parameters serialized as a stable memoization key by the generated shell. */
export function parseExpoRuntimeRouteParams(
  serialized: string,
): ExpoRuntimeRouteSnapshot['params'] {
  const parsed: unknown = JSON.parse(serialized);
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return {};
  return Object.fromEntries(
    Object.entries(parsed).flatMap(([key, value]): [string, readonly string[] | string][] =>
      typeof value === 'string'
        ? [[key, value]]
        : Array.isArray(value) && value.every((item) => typeof item === 'string')
          ? [[key, value as readonly string[]]]
          : [],
    ),
  );
}
