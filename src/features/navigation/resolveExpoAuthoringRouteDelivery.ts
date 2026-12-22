import type { AppManifest } from '@ankhorage/contracts';

import type {
  ExpoAuthoringLiveConfiguration,
  ExpoAuthoringRouteDelivery,
  ExpoAuthoringRouteHost,
  ExpoAuthoringRouteParameter,
} from '../../types/expoAuthoringRouteDelivery';

/*** Resolve injected Navigator metadata and host-owned live state into one ordinary RuntimeScreen delivery. */
export function resolveExpoAuthoringRouteDelivery(
  configuration: ExpoAuthoringLiveConfiguration,
  host: ExpoAuthoringRouteHost,
): ExpoAuthoringRouteDelivery {
  const route = configuration.routes.find(({ id }) => id === host.route.id);
  if (route === undefined) {
    return unavailable(host, `Authoring route '${host.route.id}' is not declared.`);
  }
  if (route.availability === 'unavailable') {
    return unavailable(host, route.reason ?? `Authoring route '${route.id}' is unavailable.`);
  }
  if (!matchesResolvedRoutePathname(route.pathname, host.route.pathname)) {
    return unavailable(host, `Authoring route '${route.id}' does not match its declared pathname.`);
  }
  if (
    configuration.manifestMutationCapabilities !== undefined &&
    configuration.manifestMutationCapabilities.length > 0 &&
    host.capabilityExecutor === undefined &&
    host.rendererConfig?.executeCapability === undefined
  ) {
    return unavailable(host, `Authoring route '${route.id}' has no scoped capability executor.`);
  }
  const parameterError = getRouteParameterError(host);
  if (parameterError !== undefined) return unavailable(host, parameterError);
  const root = configuration.screens[route.id];
  if (root === undefined) {
    return unavailable(
      host,
      `Authoring route '${route.id}' is manifest-ready without a canonical screen.`,
    );
  }
  return {
    manifest: createAuthoringManifest(host.manifest, configuration.dataBindings),
    rendererConfig: createAuthoringRendererConfig(host),
    route: host.route,
    routeParameters: host.routeParameters,
    screen: { id: route.id, name: route.id, root },
    ...(host.stateAdapter === undefined ? {} : { stateAdapter: host.stateAdapter }),
    status: 'available',
  };
}

/*** Match Templates' canonical colon declaration against Navigator's published Expo Router pathname. */
function matchesResolvedRoutePathname(declaredPathname: string, resolvedPathname: string): boolean {
  const expectedResolvedPathname = declaredPathname
    .split('/')
    .map((segment) => (segment.startsWith(':') ? `[${segment.slice(1)}]` : segment))
    .join('/');
  return expectedResolvedPathname === resolvedPathname;
}

/*** Preserve the canonical binding registry in a transient runtime manifest without persisting host state. */
function createAuthoringManifest(
  manifest: AppManifest,
  dataBindings: ExpoAuthoringLiveConfiguration['dataBindings'],
): AppManifest {
  return { ...manifest, dataBindings };
}

/*** Scope live project, route, selection, registry, and capability execution to the rendered authoring route. */
function createAuthoringRendererConfig(host: ExpoAuthoringRouteHost) {
  const { rendererConfig } = host;
  return {
    ...rendererConfig,
    bindingContext: {
      ...rendererConfig?.bindingContext,
      authoring: {
        projectRevision: host.projectRevision,
        route: { declared: host.route, values: host.routeParameters },
        selectedNodes: host.selectedNodes,
      },
    },
    executeCapability: host.capabilityExecutor ?? rendererConfig?.executeCapability,
    registry: host.componentRegistry,
    stateAdapter: host.stateAdapter ?? rendererConfig?.stateAdapter,
  };
}

/*** Reject observed values that do not respect Navigator's published path/query declaration. */
function getRouteParameterError(host: ExpoAuthoringRouteHost): string | undefined {
  const parameters = [...host.route.parameters.path, ...host.route.parameters.query];
  const declared = new Map(parameters.map((parameter) => [parameter.name, parameter]));
  const unknown = Object.keys(host.routeParameters).find((name) => !declared.has(name));
  if (unknown !== undefined) {
    return `Authoring route '${host.route.id}' received undeclared parameter '${unknown}'.`;
  }
  return host.route.parameters.path
    .map((parameter) => getPathParameterError(host, parameter))
    .find((error): error is string => error !== undefined);
}

/*** Require every declared path parameter to have exactly one observed router value. */
function getPathParameterError(
  host: ExpoAuthoringRouteHost,
  parameter: ExpoAuthoringRouteParameter,
): string | undefined {
  const { routeParameters } = host;
  const value = routeParameters[parameter.name];
  if (typeof value === 'string') return undefined;
  return `Authoring route '${host.route.id}' is missing path parameter '${parameter.name}'.`;
}

/*** Return an explicit unavailable result without trying to resolve or synthesize a host route. */
function unavailable(host: ExpoAuthoringRouteHost, reason: string): ExpoAuthoringRouteDelivery {
  return { reason, route: host.route, status: 'unavailable' };
}
