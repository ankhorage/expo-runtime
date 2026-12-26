import type { ExpoRuntimeRouterAdapter, ExpoRuntimeRouterHost } from '../../types/expoRuntimeRoute';

/*** Adapt the host's typed imperative router to Runtime's validated dynamic navigation boundary. */
export function createExpoRuntimeRouterAdapter(
  router: ExpoRuntimeRouterHost,
): ExpoRuntimeRouterAdapter {
  return {
    back: () => {
      Reflect.apply(router.back, router, []);
    },
    canGoBack: () => Reflect.apply(router.canGoBack, router, []),
    navigate: (target) => {
      Reflect.apply(router.navigate, router, [target]);
    },
    replace: (target) => {
      Reflect.apply(router.replace, router, [target]);
    },
  };
}
