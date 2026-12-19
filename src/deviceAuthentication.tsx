import * as LocalAuthentication from 'expo-local-authentication';
import React from 'react';
import { AppState } from 'react-native';

import type { DeviceAuthenticationPolicy } from '@ankhorage/contracts/device-authentication';

import {
  authenticateExpoDeviceAsync,
  type ExpoDeviceAuthenticationResult,
  shouldLockAfterBackground,
} from './features/deviceAuthentication/deviceAuthenticationRuntime';

export type { ExpoDeviceAuthenticationResult } from './features/deviceAuthentication/deviceAuthenticationRuntime';

export interface ExpoDeviceAuthenticationContextValue {
  readonly isLocked: boolean;
  readonly confirmSensitiveActionAsync: () => Promise<ExpoDeviceAuthenticationResult>;
  readonly lock: () => void;
  readonly unlockAsync: () => Promise<ExpoDeviceAuthenticationResult>;
}

export interface ExpoDeviceAuthenticationProviderProps {
  readonly children: React.ReactNode;
  readonly policy?: DeviceAuthenticationPolicy;
}

/*** Provides launch, background, manual, and sensitive-action device authentication for native Expo apps. */
export function ExpoDeviceAuthenticationProvider(props: ExpoDeviceAuthenticationProviderProps) {
  const { children, policy } = props;
  const [isLocked, setIsLocked] = React.useState(policy?.appLock?.launchLock === true);
  const { confirmSensitiveActionAsync, lock, unlockAsync } = useDeviceAuthenticationActions(
    policy,
    setIsLocked,
  );
  useDeviceAuthenticationLifecycle(policy, isLocked, setIsLocked, unlockAsync);
  const value = React.useMemo<ExpoDeviceAuthenticationContextValue>(
    () => ({ confirmSensitiveActionAsync, isLocked, lock, unlockAsync }),
    [confirmSensitiveActionAsync, isLocked, lock, unlockAsync],
  );

  return (
    <ExpoDeviceAuthenticationContext.Provider value={value}>
      {isLocked ? null : children}
    </ExpoDeviceAuthenticationContext.Provider>
  );
}

/*** Coordinate one native prompt at a time for explicit unlock and sensitive-action confirmation. */
function useDeviceAuthenticationActions(
  policy: DeviceAuthenticationPolicy | undefined,
  setIsLocked: React.Dispatch<React.SetStateAction<boolean>>,
) {
  const pendingAuthentication = React.useRef<Promise<ExpoDeviceAuthenticationResult> | undefined>(
    undefined,
  );

  const authenticateAsync = React.useCallback(
    (promptMessage: string) => {
      const pending = pendingAuthentication.current;
      if (pending !== undefined) return pending;

      const authentication = authenticateExpoDeviceAsync(
        LocalAuthentication,
        policy,
        promptMessage,
      );
      pendingAuthentication.current = authentication;
      void authentication.finally(() => {
        pendingAuthentication.current = undefined;
      });
      return authentication;
    },
    [policy],
  );

  const unlockAsync = React.useCallback(async () => {
    const result = await authenticateAsync('Unlock this app.');
    if (result.status === 'authenticated') setIsLocked(false);
    return result;
  }, [authenticateAsync, setIsLocked]);

  const confirmSensitiveActionAsync = React.useCallback(
    () => authenticateAsync('Confirm this sensitive action.'),
    [authenticateAsync],
  );

  const lock = React.useCallback(() => {
    setIsLocked(true);
  }, [setIsLocked]);

  return { confirmSensitiveActionAsync, lock, unlockAsync };
}

/*** Lock before resumed content renders after launch or a policy-defined background interval. */
function useDeviceAuthenticationLifecycle(
  policy: DeviceAuthenticationPolicy | undefined,
  isLocked: boolean,
  setIsLocked: React.Dispatch<React.SetStateAction<boolean>>,
  unlockAsync: () => Promise<ExpoDeviceAuthenticationResult>,
): void {
  const backgroundAt = React.useRef<number | undefined>(undefined);

  React.useEffect(() => {
    if (!isLocked || policy?.appLock?.launchLock !== true) return;
    void Promise.resolve().then(unlockAsync);
  }, [isLocked, policy?.appLock?.launchLock, unlockAsync]);

  React.useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        const startedAt = backgroundAt.current;
        backgroundAt.current = undefined;
        if (startedAt === undefined || !shouldLockAfterBackground(policy, Date.now() - startedAt))
          return;
        setIsLocked(true);
        void unlockAsync();
        return;
      }
      backgroundAt.current = Date.now();
    });
    return () => subscription.remove();
  }, [policy, setIsLocked, unlockAsync]);
}

/*** Read the native app-lock controls from the nearest Expo device-authentication provider. */
export function useExpoDeviceAuthentication(): ExpoDeviceAuthenticationContextValue {
  const value = React.useContext(ExpoDeviceAuthenticationContext);
  if (value === undefined) throw new Error('ExpoDeviceAuthenticationProvider is required.');
  return value;
}

const ExpoDeviceAuthenticationContext = React.createContext<
  ExpoDeviceAuthenticationContextValue | undefined
>(undefined);
