/*** Enable the ZORA bottom-sheet host beneath the gesture root its native sheets require. */
export function renderGeneratedRuntimeBottomSheet(
  source: string,
  bottomSheetEnabled: boolean,
): string {
  if (!bottomSheetEnabled) return source;
  const styled = source.replace(
    /^\/\*\* Compose the Runtime contexts/mu,
    (comment) => `const GESTURE_ROOT_STYLE = { flex: 1 } as const;\n${comment}`,
  );
  return styled.replace(
    /^( *)<ZoraProvider\n[\s\S]*?^\1<\/ZoraProvider>$/mu,
    (provider, indent: string) =>
      [
        `${indent}<GestureHandlerRootView style={GESTURE_ROOT_STYLE}>`,
        ...provider
          .replace('<ZoraProvider\n', `<ZoraProvider\n${indent}  bottomSheet\n`)
          .split('\n')
          .map((line) => `  ${line}`),
        `${indent}</GestureHandlerRootView>`,
      ].join('\n'),
  );
}
