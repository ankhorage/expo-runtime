import React from 'react';

import type { DeviceAuthenticationPolicy } from '@ankhorage/contracts/device-authentication';

import type { ExpoDeviceAuthenticationResult } from './features/deviceAuthentication/deviceAuthenticationRuntime';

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

/*** Preserve web content while reporting that Expo native device authentication is unavailable on web. */
export function ExpoDeviceAuthenticationProvider(props: ExpoDeviceAuthenticationProviderProps) {
  return <>{props.children}</>;
}

/*** Report the explicit unsupported web state without attempting a browser authentication fallback. */
export function useExpoDeviceAuthentication(): ExpoDeviceAuthenticationContextValue {
  return {
    confirmSensitiveActionAsync: unavailableDeviceAuthenticationAsync,
    isLocked: false,
    lock: () => undefined,
    unlockAsync: unavailableDeviceAuthenticationAsync,
  };
}

/*** Resolve a fixed unavailable result because the Expo native device-authentication adapter has no web implementation. */
function unavailableDeviceAuthenticationAsync(): Promise<ExpoDeviceAuthenticationResult> {
  return Promise.resolve({
    error: 'Expo device authentication is unavailable on web.',
    status: 'unavailable',
  });
}
