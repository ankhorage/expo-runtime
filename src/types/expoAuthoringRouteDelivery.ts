import type {
  AppManifest,
  ComponentDataBindingRegistry,
  ScreenSpec,
  StateAdapter,
  UiNode,
} from '@ankhorage/contracts';
import type {
  ComponentRegistry,
  RuntimeCapabilityExecutor,
  RuntimeRendererConfig,
} from '@ankhorage/runtime';

/*** Describe one owner-published Authoring route without assigning an implementation to Runtime. */
export interface ExpoAuthoringRoute {
  readonly availability: 'manifest-ready' | 'unavailable';
  readonly id: string;
  readonly pathname: string;
  readonly reason?: string;
}

/*** Accept the serializable route and screen values returned by Templates' canonical authoring configuration. */
export interface ExpoAuthoringRouteConfiguration {
  readonly routes: readonly ExpoAuthoringRoute[];
  readonly screens: Readonly<Record<string, UiNode | undefined>>;
}

/*** Identify the host-owned modules that compose generated Authoring routes with the normal Runtime renderer. */
export interface ExpoAuthoringRouteRuntime {
  readonly componentRegistryExportName: string;
  readonly componentRegistryModuleSpecifier: string;
  readonly manifestModuleSpecifier: string;
}

/*** Record one deterministic Expo Router file generated from a canonical manifest-ready Authoring route. */
export interface ExpoAuthoringRouteFile {
  readonly relativePath: string;
  readonly route: ExpoAuthoringRoute;
  readonly source: string;
}

/*** Preserve Navigator's published route result without adding Navigator as an Expo Runtime dependency. */
export interface ExpoAuthoringResolvedRoute {
  readonly expoRouterPath: string;
  readonly id: string;
  readonly parameters: {
    readonly path: readonly ExpoAuthoringRouteParameter[];
    readonly query: readonly ExpoAuthoringRouteParameter[];
  };
  readonly pathname: string;
}

/*** Describe one Navigator-declared path or query parameter after the host has resolved the route. */
export interface ExpoAuthoringRouteParameter {
  readonly location: 'path' | 'query';
  readonly name: string;
}

/*** Identify the host-owned project revision whose live authoring state is rendered. */
export interface ExpoAuthoringProjectRevision {
  readonly projectId: string;
  readonly revisionId: string;
}

/*** Supply the observed router values separately from Navigator's declared route metadata. */
export type ExpoAuthoringRouteParameters = Readonly<
  Record<string, readonly string[] | string | undefined>
>;

/*** Supply host-scoped live state to one authoring route without making it build-time data. */
export interface ExpoAuthoringRouteHost {
  readonly componentRegistry: ComponentRegistry;
  readonly manifest: AppManifest;
  readonly projectRevision: ExpoAuthoringProjectRevision;
  readonly route: ExpoAuthoringResolvedRoute;
  readonly routeParameters: ExpoAuthoringRouteParameters;
  readonly selectedNodes: Readonly<Record<string, UiNode | undefined>>;
  readonly capabilityExecutor?: RuntimeCapabilityExecutor;
  readonly rendererConfig?: RuntimeRendererConfig;
  readonly stateAdapter?: StateAdapter;
}

/*** Record the live RuntimeScreen inputs for a host route that remains available. */
export interface ExpoAuthoringRouteDeliveryAvailable {
  readonly manifest: AppManifest;
  readonly rendererConfig: RuntimeRendererConfig;
  readonly route: ExpoAuthoringResolvedRoute;
  readonly routeParameters: ExpoAuthoringRouteParameters;
  readonly screen: ScreenSpec;
  readonly status: 'available';
  readonly stateAdapter?: StateAdapter;
}

/*** Preserve an unavailable owner route or missing host authority as an explicit non-renderable result. */
export interface ExpoAuthoringRouteDeliveryUnavailable {
  readonly reason: string;
  readonly route: ExpoAuthoringResolvedRoute;
  readonly status: 'unavailable';
}

/*** Distinguish live host routes that Runtime can render from routes that their owners have withheld. */
export type ExpoAuthoringRouteDelivery =
  ExpoAuthoringRouteDeliveryAvailable | ExpoAuthoringRouteDeliveryUnavailable;

/*** Accept the live Templates configuration that supplies canonical screens and binding definitions. */
export interface ExpoAuthoringLiveConfiguration extends ExpoAuthoringRouteConfiguration {
  readonly dataBindings: ComponentDataBindingRegistry;
  readonly manifestMutationCapabilities?: readonly string[];
}
