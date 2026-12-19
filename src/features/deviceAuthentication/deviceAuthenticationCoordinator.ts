import type { ExpoDeviceAuthenticationResult } from './deviceAuthenticationRuntime';

type AuthenticationIntent = 'sensitiveAction' | 'unlock';

interface PendingAuthentication {
  readonly intent: AuthenticationIntent;
  readonly promise: Promise<ExpoDeviceAuthenticationResult>;
}

export interface DeviceAuthenticationCoordinator {
  readonly confirmSensitiveActionAsync: () => Promise<ExpoDeviceAuthenticationResult>;
  readonly lock: () => void;
  readonly unlockAsync: () => Promise<ExpoDeviceAuthenticationResult>;
}

/*** Coordinate mutually exclusive native prompts without allowing an obsolete unlock to change lock state. */
export function createDeviceAuthenticationCoordinator(
  authenticateAsync: (promptMessage: string) => Promise<ExpoDeviceAuthenticationResult>,
  onLock: () => void,
  onUnlock: () => void,
): DeviceAuthenticationCoordinator {
  let lockGeneration = 0;
  let pending: PendingAuthentication | undefined;

  const authenticateForIntentAsync = (
    intent: AuthenticationIntent,
    promptMessage: string,
  ): Promise<ExpoDeviceAuthenticationResult> => {
    if (pending !== undefined) {
      return pending.intent === intent
        ? pending.promise
        : Promise.resolve({ error: 'authentication_in_progress', status: 'cancelled' });
    }

    const requestLockGeneration = lockGeneration;
    const promise = authenticateAsync(promptMessage).then((result) => {
      if (
        intent === 'unlock' &&
        result.status === 'authenticated' &&
        requestLockGeneration === lockGeneration
      ) {
        onUnlock();
      }
      return result;
    });
    pending = { intent, promise };
    void promise.finally(() => {
      if (pending?.promise === promise) pending = undefined;
    });
    return promise;
  };

  return {
    confirmSensitiveActionAsync: () =>
      authenticateForIntentAsync('sensitiveAction', 'Confirm this sensitive action.'),
    lock: () => {
      lockGeneration += 1;
      onLock();
    },
    unlockAsync: () => authenticateForIntentAsync('unlock', 'Unlock this app.'),
  };
}
