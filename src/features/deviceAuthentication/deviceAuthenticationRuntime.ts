import type { DeviceAuthenticationPolicy } from '@ankhorage/contracts/device-authentication';

export type ExpoDeviceAuthenticationResult =
  | { readonly error: string; readonly status: 'cancelled' | 'failed' | 'unavailable' }
  | { readonly status: 'authenticated' };

export interface ExpoLocalAuthenticationAdapter {
  readonly SecurityLevel: {
    readonly BIOMETRIC_STRONG: number;
    readonly BIOMETRIC_WEAK: number;
  };
  authenticateAsync(options: {
    readonly biometricsSecurityLevel: 'strong' | 'weak';
    readonly disableDeviceFallback: boolean;
    readonly promptMessage: string;
  }): Promise<{ readonly success: boolean; readonly error?: string }>;
  getEnrolledLevelAsync(): Promise<number>;
  hasHardwareAsync(): Promise<boolean>;
  isEnrolledAsync(): Promise<boolean>;
}

/*** Authenticate through Expo Local Authentication without treating manifest metadata as a grant. */
export async function authenticateExpoDeviceAsync(
  adapter: ExpoLocalAuthenticationAdapter,
  policy: DeviceAuthenticationPolicy | undefined,
  promptMessage: string,
): Promise<ExpoDeviceAuthenticationResult> {
  try {
    if (!(await adapter.hasHardwareAsync()))
      return unavailableResult('Device authentication is unavailable.');
    if (!(await adapter.isEnrolledAsync()))
      return unavailableResult('Device authentication is not enrolled.');

    const requiredLevel = securityLevel(policy);
    if ((await adapter.getEnrolledLevelAsync()) < requiredLevel) {
      return unavailableResult(
        'The enrolled device authentication does not meet the required security level.',
      );
    }

    const result = await adapter.authenticateAsync({
      biometricsSecurityLevel: policy?.biometricSecurityLevel ?? 'strong',
      disableDeviceFallback: policy?.deviceCredentialFallback !== true,
      promptMessage,
    });
    if (result.success) return { status: 'authenticated' };
    return result.error === 'user_cancel' || result.error === 'system_cancel'
      ? { error: result.error, status: 'cancelled' }
      : { error: result.error ?? 'authentication_failed', status: 'failed' };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : 'authentication_failed',
      status: 'failed',
    };
  }
}

/*** Decide whether one completed background interval requires the app to lock before content resumes. */
export function shouldLockAfterBackground(
  policy: DeviceAuthenticationPolicy | undefined,
  backgroundDurationMs: number,
): boolean {
  const timeout = policy?.appLock?.backgroundTimeoutMs;
  return (
    timeout !== undefined &&
    Number.isFinite(backgroundDurationMs) &&
    backgroundDurationMs >= timeout
  );
}

/*** Resolve the Expo enrollment threshold from the portable strong-or-weak policy. */
function securityLevel(policy: DeviceAuthenticationPolicy | undefined): number {
  return policy?.biometricSecurityLevel === 'weak' ? adapterLevel('weak') : adapterLevel('strong');
}

/*** Keep the portable security names independent of Expo's numeric enum representation. */
function adapterLevel(level: 'strong' | 'weak'): number {
  return level === 'strong' ? 3 : 2;
}

/*** Produce a stable unavailable result without exposing device implementation details. */
function unavailableResult(error: string): ExpoDeviceAuthenticationResult {
  return { error, status: 'unavailable' };
}
