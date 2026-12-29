/*** Add the one Expo adapter override only when Runtime selected its corresponding platform capability. */
export function createGeneratedRuntimeComponentRegistryExpression(
  barcodeScannerEnabled: boolean,
): string {
  return barcodeScannerEnabled
    ? 'createComponentRegistry(runtimeComponentRegistry, { BarcodeScannerView: ExpoBarcodeScannerAdapter })'
    : 'runtimeComponentRegistry';
}
