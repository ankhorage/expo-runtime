/*** Compose the API executor with the Auth or application executor that takes precedence over it. */
export function createGeneratedRuntimeCapabilityExecutorSource(
  capabilityExecutor: string | undefined,
): string {
  return capabilityExecutor === undefined
    ? 'composeRuntimeCapabilityExecutor({ apiCapabilityExecutor })'
    : `composeRuntimeCapabilityExecutor({
          apiCapabilityExecutor,
          capabilityExecutor: ${capabilityExecutor},
        })`;
}
