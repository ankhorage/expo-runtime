import { RuntimeRendererConfigProvider, RuntimeScreen } from '@ankhorage/runtime';

import type { ExpoAuthoringRouteDeliveryAvailable } from '../../types/expoAuthoringRouteDelivery';

/*** Render an available live authoring route through Runtime's ordinary screen and renderer configuration path. */
export function ExpoAuthoringRouteScreen({
  delivery,
}: {
  readonly delivery: ExpoAuthoringRouteDeliveryAvailable;
}) {
  return (
    <RuntimeRendererConfigProvider value={delivery.rendererConfig}>
      <RuntimeScreen
        manifest={delivery.manifest}
        registry={delivery.rendererConfig.registry}
        screen={delivery.screen}
        stateAdapter={delivery.stateAdapter}
      />
    </RuntimeRendererConfigProvider>
  );
}
