import type { GeneratedAuthProvider } from './generatedAuthProvider';

/*** Render the generated authenticated broker-host resolver for the selected Auth provider. */
export function createGeneratedRuntimeAuthenticatedHostSource(
  authProvider: GeneratedAuthProvider,
): string {
  return authProvider === 'neon'
    ? `/** Resolve the configured public broker host or Neon's browser same-origin fallback. */
function resolveAuthenticatedRuntimeOperationHost() {${'\n'}  const configuredHost = process.env.EXPO_PUBLIC_ANKH_RUNTIME_HOST_URL?.trim();${'\n'}  return configuredHost === undefined || configuredHost === ''
    ? typeof window === 'undefined'
      ? undefined
      : window.location.origin
    : configuredHost;
}`
    : `/** Resolve the configured public broker host for the selected Auth provider. */
function resolveAuthenticatedRuntimeOperationHost() {
  return process.env.EXPO_PUBLIC_ANKH_RUNTIME_HOST_URL?.trim();
}`;
}
