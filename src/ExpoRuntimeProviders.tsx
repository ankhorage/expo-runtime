import React from 'react';

import { createPermissionClient, PermissionsProvider } from './permissionRuntime';
import type { ExpoRuntimeProviderId } from './resolveExpoRuntimePlan';

const permissionClient = createPermissionClient();

export interface ExpoRuntimeProvidersProps {
  readonly children: React.ReactNode;
  readonly providers?: readonly ExpoRuntimeProviderId[];
}

/*** Composes the declared optional Expo runtime providers around generated application content. */
export function ExpoRuntimeProviders(props: ExpoRuntimeProvidersProps) {
  const { children, providers = [] } = props;
  const permissionContent = providers.includes('permissions') ? (
    <PermissionsProvider client={permissionClient}>{children}</PermissionsProvider>
  ) : (
    children
  );

  return providers.includes('permissions') ? permissionContent : <>{children}</>;
}
