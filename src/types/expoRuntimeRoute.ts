export interface ExpoRuntimeRouteResolution {
  readonly resolvedPath: string;
  readonly unusedParams: Record<string, number | string>;
}

/** Observed Expo Router location: the actual pathname and its safe serializable parameters. */
export interface ExpoRuntimeRouteSnapshot {
  readonly pathname: string;
  readonly params: Readonly<Record<string, string | readonly string[] | undefined>>;
}

/** Serializable value exposed to Runtime bindings as `navigator.route`. */
export interface ExpoRuntimeRouteContext {
  readonly [key: string]:
    string | null | readonly string[] | Readonly<Record<string, string | readonly string[]>>;
  /** Stable manifest route name, or null when the pathname matches no declared route. */
  readonly route: string | null;
  readonly path: string;
  readonly params: Readonly<Record<string, string | readonly string[]>>;
}

/** Minimal host router surface; the host supplies its one existing Expo Router instance. */
export interface ExpoRuntimeRouterAdapter {
  readonly navigate: (target: {
    readonly pathname: string;
    readonly params: Readonly<Record<string, number | string>>;
  }) => void;
}

/** The host-owned imperative navigation capability, which may have generated Expo Router route types. */
export interface ExpoRuntimeRouterHost {
  readonly navigate: (target: never) => void;
}

/** One manifest route that can be matched to or navigated by its canonical public path. */
export interface ExpoRuntimeDeclaredRoute {
  readonly name: string;
  readonly path: string;
}
