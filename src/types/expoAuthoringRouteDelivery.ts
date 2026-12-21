import type { UiNode } from '@ankhorage/contracts';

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
