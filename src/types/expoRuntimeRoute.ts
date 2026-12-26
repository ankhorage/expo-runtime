export interface ExpoRuntimeRouteResolution {
  readonly resolvedPath: string;
  readonly unusedParams: Record<string, number | string>;
}

/** Observed Expo Router location: the actual pathname and its safe serializable parameters. */
export interface ExpoRuntimeRouteSnapshot {
  readonly params: Readonly<Record<string, readonly string[] | string | undefined>>;
  readonly pathname: string;
}

/** Serializable value exposed to Runtime bindings as `navigator.route`. */
export interface ExpoRuntimeRouteContext {
  readonly params: Readonly<Record<string, readonly string[] | string>>;
  readonly path: string;
  /** Stable manifest route name, or null when the pathname matches no declared route. */
  readonly route: null | string;
  readonly [key: string]:
    null | Readonly<Record<string, readonly string[] | string>> | readonly string[] | string;
}

/** Minimal host router surface; the host supplies its one existing Expo Router instance. */
export interface ExpoRuntimeRouterAdapter {
  readonly back: () => void;
  readonly canGoBack: () => boolean;
  readonly navigate: (target: {
    readonly params: Readonly<Record<string, number | string>>;
    readonly pathname: string;
  }) => void;
  readonly replace: (target: {
    readonly params: Readonly<Record<string, number | string>>;
    readonly pathname: string;
  }) => void;
}

/** The host-owned imperative navigation capability, which may have generated Expo Router route types. */
export interface ExpoRuntimeRouterHost {
  readonly back: () => void;
  readonly canGoBack: () => boolean;
  readonly navigate: (target: never) => void;
  readonly replace: (target: never) => void;
}

/** One manifest route that can be matched to or navigated by its canonical public path. */
export interface ExpoRuntimeDeclaredRoute {
  readonly name: string;
  readonly path: string;
}
