/** Concrete native status bar state: icon style resolved against the effective theme, and visibility. */
export interface ExpoRuntimeStatusBarState {
  readonly hidden: boolean;
  readonly style: 'dark' | 'light';
}

/** Observed host inputs that select and resolve the status bar for the active route. */
export interface ExpoRuntimeStatusBarContext {
  /** Stable manifest route name of the active screen, or null when no declared route matches. */
  readonly route: null | string;
  /** Operating-system color scheme, used only when the manifest does not pin a theme mode. */
  readonly systemColorScheme?: 'dark' | 'light' | null;
}
