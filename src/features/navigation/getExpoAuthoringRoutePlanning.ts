import type {
  ExpoAuthoringRoute,
  ExpoAuthoringRouteConfiguration,
} from '../../types/expoAuthoringRouteDelivery';

export interface ExpoAuthoringRoutePlanning {
  readonly route: ExpoAuthoringRoute;
  readonly status: ExpoAuthoringRoute['availability'];
}

/*** Describe the host-supplied canonical Authoring route catalogue without inventing unavailable screens. */
export function getExpoAuthoringRoutePlanning(
  configuration: ExpoAuthoringRouteConfiguration,
): readonly ExpoAuthoringRoutePlanning[] {
  return configuration.routes.map(createExpoAuthoringRoutePlanning);
}

/*** Preserve Templates availability as the Runtime delivery decision. */
function createExpoAuthoringRoutePlanning(route: ExpoAuthoringRoute): ExpoAuthoringRoutePlanning {
  return { route, status: route.availability };
}
