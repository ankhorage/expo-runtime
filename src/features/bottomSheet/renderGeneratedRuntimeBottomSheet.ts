/*** Enable the ZORA bottom-sheet host beneath the gesture root its native sheets require. */
export function renderGeneratedRuntimeBottomSheet(
  source: string,
  bottomSheetEnabled: boolean,
): string {
  if (!bottomSheetEnabled) return source;
  const styled = source.replace(
    /^\/\*\* Render the generated Runtime providers/mu,
    (comment) => `const GESTURE_ROOT_STYLE = { flex: 1 } as const;\n${comment}`,
  );
  return styled.replace(/^ {4}<ZoraProvider\n[\s\S]*?^ {4}<\/ZoraProvider>$/mu, (provider) =>
    [
      '    <GestureHandlerRootView style={GESTURE_ROOT_STYLE}>',
      ...provider
        .replace('<ZoraProvider\n', '<ZoraProvider\n      bottomSheet\n')
        .split('\n')
        .map((line) => `  ${line}`),
      '    </GestureHandlerRootView>',
    ].join('\n'),
  );
}
