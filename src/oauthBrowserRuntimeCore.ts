export type ExpoOAuthBrowserRuntimeReadiness =
  | {
      readonly message: string;
      readonly reason: 'expo-go';
      readonly status: 'unsupported';
    }
  | { readonly status: 'ready' };

export interface ExpoOAuthBrowserRuntimeEnvironment {
  readonly appOwnership: unknown;
  readonly executionEnvironment: unknown;
  readonly expoGoConfig: unknown;
}

export function resolveExpoOAuthBrowserRuntimeReadinessFromEnvironment(
  environment: ExpoOAuthBrowserRuntimeEnvironment,
): ExpoOAuthBrowserRuntimeReadiness {
  if (environment.appOwnership !== 'expo') {
    return { status: 'ready' };
  }

  return {
    status: 'unsupported',
    reason: 'expo-go',
    message:
      'Brokered OAuth requires a development or standalone build with the configured app scheme; Expo Go cannot provide a stable OAuth callback scheme.',
  };
}
