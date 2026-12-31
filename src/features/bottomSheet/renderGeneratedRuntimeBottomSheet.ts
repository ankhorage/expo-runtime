/*** Enable the ZORA bottom-sheet host beneath the gesture root its native sheets require. */
export function renderGeneratedRuntimeBottomSheet(
  source: string,
  bottomSheetEnabled: boolean,
): string {
  if (!bottomSheetEnabled) return source;
  return source.replace(/^ {4}<ZoraProvider\n[\s\S]*?^ {4}<\/ZoraProvider>$/mu, (provider) =>
    [
      '    <GestureHandlerRootView style={{ flex: 1 }}>',
      ...provider
        .replace('<ZoraProvider\n', '<ZoraProvider\n      bottomSheet\n')
        .split('\n')
        .map((line) => `  ${line}`),
      '    </GestureHandlerRootView>',
    ].join('\n'),
  );
}
