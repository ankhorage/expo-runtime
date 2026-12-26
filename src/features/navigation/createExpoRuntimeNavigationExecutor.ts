import type { NavigatorNode } from '@ankhorage/contracts';
import type {
  RuntimeCapabilityExecutionArgs,
  RuntimeCapabilityExecutionResult,
  RuntimeCapabilityExecutor,
} from '@ankhorage/runtime';

import type { ExpoRuntimeRouterAdapter } from '../../types/expoRuntimeRoute';

import { collectExpoRuntimeRoutes } from './collectExpoRuntimeRoutes';
import { resolveExpoRuntimeRoutePath } from './resolveExpoRuntimeRoutePath';

export interface CreateExpoRuntimeNavigationExecutorOptions {
  /** Executes every capability this executor does not own, preserving API and application execution. */
  readonly fallback: RuntimeCapabilityExecutor;
  readonly navigator: NavigatorNode;
  readonly router: ExpoRuntimeRouterAdapter;
}

/*** Execute declared Navigator actions on the host's existing router and delegate every other capability unchanged. */
export function createExpoRuntimeNavigationExecutor(
  options: CreateExpoRuntimeNavigationExecutorOptions,
): RuntimeCapabilityExecutor {
  return (args) =>
    args.capability === 'navigator.navigate'
      ? Promise.resolve(navigate(options, args))
      : args.capability === 'navigator.back'
        ? Promise.resolve(back(options, args))
        : options.fallback(args);
}

/*** Resolve one declared route and invoke the router exactly once. */
function navigate(
  options: CreateExpoRuntimeNavigationExecutorOptions,
  args: RuntimeCapabilityExecutionArgs,
): RuntimeCapabilityExecutionResult {
  const input = readNavigateInput(args.input);
  if (input === undefined) {
    return failure(
      'invalid-input',
      "Capability 'navigator.navigate' requires a route and optional string or number params.",
    );
  }
  const target = resolveNavigationTarget(options, input);
  if (target === undefined) return undeclaredRoute(input.route);
  try {
    options.router.navigate({ pathname: target.pathname, params: target.params });
    return { ok: true, data: { route: target.route, path: target.pathname } };
  } catch (error) {
    return failure('adapter-error', error instanceof Error ? error.message : 'Navigation failed.');
  }
}

/*** Return to history once, replace with a declared fallback when needed, or leave the route unchanged. */
function back(
  options: CreateExpoRuntimeNavigationExecutorOptions,
  args: RuntimeCapabilityExecutionArgs,
): RuntimeCapabilityExecutionResult {
  try {
    if (options.router.canGoBack()) {
      options.router.back();
      return { ok: true, data: null };
    }
    const input = readBackInput(args.input);
    if (input === null) {
      return failure(
        'invalid-input',
        "Capability 'navigator.back' accepts an optional fallback route with optional string or number params.",
      );
    }
    if (input.fallback === undefined) return { ok: true, data: null };
    const target = resolveNavigationTarget(options, input.fallback);
    if (target === undefined) return undeclaredRoute(input.fallback.route);
    options.router.replace({ pathname: target.pathname, params: target.params });
    return { ok: true, data: null };
  } catch (error) {
    return failure('adapter-error', error instanceof Error ? error.message : 'Navigation failed.');
  }
}

/*** Accept only a route string and primitive params that Expo Router can serialize. */
function readNavigateInput(
  input: unknown,
): undefined | { readonly params: Record<string, number | string>; readonly route: string } {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return undefined;
  const route: unknown = Reflect.get(input, 'route');
  const params: unknown = Reflect.get(input, 'params') ?? {};
  if (typeof route !== 'string' || route.length === 0) return undefined;
  if (typeof params !== 'object' || params === null || Array.isArray(params)) return undefined;
  const entries = Object.entries(params);
  const valid = entries.every(
    ([, value]) =>
      typeof value === 'string' || (typeof value === 'number' && Number.isFinite(value)),
  );
  return valid ? { route, params: Object.fromEntries(entries) } : undefined;
}

/*** Accept an omitted fallback or one route input that uses the normal navigation parameter rules. */
function readBackInput(input: unknown): null | {
  readonly fallback?: { readonly params: Record<string, number | string>; readonly route: string };
} {
  if (input === undefined) return {};
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return null;
  const fallback: unknown = Reflect.get(input, 'fallback');
  if (fallback === undefined) return {};
  const parsed = readNavigateInput(fallback);
  return parsed === undefined ? null : { fallback: parsed };
}

/*** Resolve one validated public route name or path to the typed Expo Router target. */
function resolveNavigationTarget(
  options: CreateExpoRuntimeNavigationExecutorOptions,
  input: { readonly params: Record<string, number | string>; readonly route: string },
):
  | undefined
  | {
      readonly params: Record<string, number | string>;
      readonly pathname: string;
      readonly route: string;
    } {
  const declared = collectExpoRuntimeRoutes(options.navigator).find(
    (route) => route.name === input.route || route.path === input.route,
  );
  if (declared === undefined) return undefined;
  const resolution = resolveExpoRuntimeRoutePath(declared.path, input.params);
  return {
    params: resolution.unusedParams,
    pathname: resolution.resolvedPath,
    route: declared.name,
  };
}

/*** Build the shared diagnostic for a fallback or direct route outside the declared navigator. */
function undeclaredRoute(route: string): RuntimeCapabilityExecutionResult {
  return failure('invalid-input', `Route '${route}' is not declared by the application navigator.`);
}

/*** Build a failed capability result with one structured diagnostic. */
function failure(code: string, message: string): RuntimeCapabilityExecutionResult {
  return { ok: false, diagnostics: [{ code, message, severity: 'error' }] };
}
