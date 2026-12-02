import type { ExpoRuntimeRouterAdapter, ExpoRuntimeRouterHost } from '../../types/expoRuntimeRoute';

/*** Adapt the host's typed imperative router to Runtime's validated dynamic navigation boundary. */
export function createExpoRuntimeRouterAdapter(
  router: ExpoRuntimeRouterHost,
): ExpoRuntimeRouterAdapter {
  return {
    navigate: (target) => {
      Reflect.apply(router.navigate, router, [target]);
    },
  };
}
