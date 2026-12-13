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

/*** Execute `navigator.navigate` once on the host's existing router and delegate every other capability unchanged. */
export function createExpoRuntimeNavigationExecutor(
  options: CreateExpoRuntimeNavigationExecutorOptions,
): RuntimeCapabilityExecutor {
  return (args) =>
    args.capability === 'navigator.navigate'
      ? Promise.resolve(navigate(options, args))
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
  const declared = collectExpoRuntimeRoutes(options.navigator).find(
    (route) => route.name === input.route || route.path === input.route,
  );
  if (declared === undefined) {
    return failure(
      'invalid-input',
      `Route '${input.route}' is not declared by the application navigator.`,
    );
  }
  const resolution = resolveExpoRuntimeRoutePath(declared.path, input.params);
  try {
    options.router.navigate({ pathname: resolution.resolvedPath, params: resolution.unusedParams });
    return { ok: true, data: { route: declared.name, path: resolution.resolvedPath } };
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

/*** Build a failed capability result with one structured diagnostic. */
function failure(code: string, message: string): RuntimeCapabilityExecutionResult {
  return { ok: false, diagnostics: [{ code, message, severity: 'error' }] };
}
