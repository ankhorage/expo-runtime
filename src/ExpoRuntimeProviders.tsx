import React from 'react';

import type { DeviceAuthenticationPolicy } from '@ankhorage/contracts/device-authentication';

import { ExpoDeviceAuthenticationProvider } from './deviceAuthentication';
import { createPermissionClient, PermissionsProvider } from './permissionRuntime';
import type { ExpoRuntimeProviderId } from './resolveExpoRuntimePlan';

const permissionClient = createPermissionClient();

export interface ExpoRuntimeProvidersProps {
  readonly children: React.ReactNode;
  readonly deviceAuthentication?: DeviceAuthenticationPolicy;
  readonly providers?: readonly ExpoRuntimeProviderId[];
}

/*** Composes the declared optional Expo runtime providers around generated application content. */
export function ExpoRuntimeProviders(props: ExpoRuntimeProvidersProps) {
  const { children, deviceAuthentication, providers = [] } = props;
  const permissionContent = providers.includes('permissions') ? (
    <PermissionsProvider client={permissionClient}>{children}</PermissionsProvider>
  ) : (
    children
  );

  if (!providers.includes('deviceAuthentication')) {
    return providers.includes('permissions') ? permissionContent : <>{children}</>;
  }

  return (
    <ExpoDeviceAuthenticationProvider policy={deviceAuthentication}>
      {permissionContent}
    </ExpoDeviceAuthenticationProvider>
  );
}
