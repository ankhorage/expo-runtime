/** Generated status bar component; it must render inside `ZoraProvider` to observe the theme mode. */
export const GENERATED_RUNTIME_STATUS_BAR_SOURCE = `/** Keep the native status bar readable on the theme mode ZORA currently renders. */
function GeneratedRuntimeStatusBar({ route }: { readonly route: string | null }) {
  const { mode } = useZoraTheme();
  const { hidden, style } = resolveExpoRuntimeStatusBar(
    { ...manifest, activeThemeMode: mode },
    { route },
  );
  return <StatusBar hidden={hidden} style={style} />;
}`;
