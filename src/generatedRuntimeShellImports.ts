import type { GeneratedRuntimeInvalidation } from './createGeneratedRuntimeInvalidation';

const CAPABILITY_BRIDGE_IMPORT = `import {
  createExpoRuntimeEventCapabilityResolver,
  createExpoRuntimeNavigationExecutor,
  createExpoRuntimeRouterAdapter,
  parseExpoRuntimeRouteParams,
  resolveExpoRuntimeRouteContext,
  resolveExpoRuntimeStatusBar,
} from '@ankhorage/expo-runtime/capability-bridge';`;

/*** Select exactly the import statements the emitted shell references so no optional binding is left unused. */
export function createGeneratedRuntimeShellImports(
  authEnabled: boolean,
  barcodeScannerEnabled: boolean,
  deviceAuthenticationEnabled: boolean,
  protectedSessionEnabled: boolean,
  statePersistenceEnabled: boolean,
  invalidation: GeneratedRuntimeInvalidation['mode'],
): readonly string[] {
  const runtimeBindings = createRuntimeBindings(
    authEnabled,
    barcodeScannerEnabled,
    statePersistenceEnabled,
  );
  return [
    createCapabilityBridgeImport(authEnabled),
    ...createOperationTransportImports(authEnabled, invalidation),
    "import { ExpoRuntimeProviders } from '@ankhorage/expo-runtime/providers';",
    ...(statePersistenceEnabled
      ? [
          "import { createLegendStateAdapter } from '@ankhorage/state-legend';",
          "import { createIndexedDbStore } from '@ankhorage/store';",
        ]
      : []),
    ...(deviceAuthenticationEnabled
      ? [
          "import { ExpoDeviceAuthenticationProvider, type ExpoDeviceAuthenticationLockedContentProps } from '@ankhorage/expo-runtime/device-authentication';",
        ]
      : []),
    ...(authEnabled ? ["import { isSerializableValue } from '@ankhorage/contracts';"] : []),
    `import {\n${runtimeBindings.map((binding) => `  ${binding},`).join('\n')}\n} from '@ankhorage/runtime';`,
    "import { ZoraProvider } from '@ankhorage/zora';",
    "import { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';",
    "import { useGlobalSearchParams, usePathname, useRouter } from 'expo-router';",
    "import { StatusBar } from 'expo-status-bar';",
    "import type { ReactNode } from 'react';",
    createReactHooksImport(protectedSessionEnabled, statePersistenceEnabled),
    createReactNativeImport(
      deviceAuthenticationEnabled,
      protectedSessionEnabled,
      statePersistenceEnabled,
    ),
    "import runtimeManifest from '../ankh.manifest';",
    "import { runtimeComponentRegistry } from './runtimeComponentRegistry';",
    "import { useGeneratedRuntimeMapMarkerImages } from './runtimeMapMarkerImages';",
    ...(barcodeScannerEnabled
      ? ["import { ExpoBarcodeScannerAdapter } from '@ankhorage/expo-runtime/barcode-scanner';"]
      : []),
    ...createAuthenticatedImports(authEnabled, protectedSessionEnabled),
  ];
}

/*** Import the reusable Auth executor only for a selected Auth provider. */
function createCapabilityBridgeImport(authEnabled: boolean): string {
  return authEnabled
    ? CAPABILITY_BRIDGE_IMPORT.replace(
        '  createExpoRuntimeEventCapabilityResolver,',
        '  createExpoRuntimeAuthCapabilityExecutor,\n  createExpoRuntimeEventCapabilityResolver,',
      )
    : CAPABILITY_BRIDGE_IMPORT;
}

/*** Import the operation transports and only the invalidation source the shell composes. */
function createOperationTransportImports(
  authEnabled: boolean,
  invalidation: GeneratedRuntimeInvalidation['mode'],
): readonly string[] {
  const invalidationBindings =
    invalidation === undefined
      ? ''
      : invalidation === 'local'
        ? ', createLocalRuntimeOperationInvalidationSource'
        : ', createAuthenticatedInternalRuntimeOperationInvalidationSource';
  return [
    `import { ${authEnabled ? 'createAuthenticatedInternalRuntimeOperationTransport, ' : ''}createLocalRuntimeOperationTransport${invalidationBindings} } from '@ankhorage/expo-runtime/local-operation-transport';`,
    ...(invalidation === undefined
      ? []
      : ["import { fetch as streamingFetch } from 'expo/fetch';"]),
  ];
}

/*** Render imports for the optional generated Auth capability. */
function createAuthenticatedImports(
  authEnabled: boolean,
  protectedSessionEnabled: boolean,
): readonly string[] {
  if (!authEnabled) return [];
  return [
    `import {
  readAuthenticatedMediaResponseAsync,
  serializeUploadAssetInputAsync,
} from '@ankhorage/expo-runtime/upload-asset';`,
    protectedSessionEnabled
      ? "import { clearProtectedSessionAsync, optInProtectedSessionAsync, optOutProtectedSessionAsync, restoreProtectedSessionAsync, runtimeAuthPort, suspendProtectedSessionAsync } from './runtimeAuth';"
      : "import { runtimeAuthPort } from './runtimeAuth';",
    "import { notifyRuntimeAuthSessionChanged, useRuntimeAuthGuardRevision } from './runtimeNavigatorGuards';",
  ];
}

/*** Render only the React hooks selected by generated optional capabilities. */
function createReactHooksImport(
  protectedSessionEnabled: boolean,
  statePersistenceEnabled: boolean,
): string {
  return protectedSessionEnabled
    ? "import { useEffect, useMemo, useRef, useState } from 'react';"
    : statePersistenceEnabled
      ? "import { useEffect, useMemo, useState } from 'react';"
      : "import { useMemo } from 'react';";
}

/*** Render only the React Native bindings selected by generated optional capabilities. */
function createReactNativeImport(
  deviceAuthenticationEnabled: boolean,
  protectedSessionEnabled: boolean,
  statePersistenceEnabled: boolean,
): string {
  return protectedSessionEnabled
    ? "import { AppState, Platform, Pressable, Text, useColorScheme, View } from 'react-native';"
    : statePersistenceEnabled
      ? "import { Platform, Text, useColorScheme, View } from 'react-native';"
      : deviceAuthenticationEnabled
        ? "import { Pressable, Text, useColorScheme, View } from 'react-native';"
        : "import { useColorScheme } from 'react-native';";
}

/*** Select the Runtime bindings referenced by the generated shell's chosen optional capabilities. */
function createRuntimeBindings(
  authEnabled: boolean,
  barcodeScannerEnabled: boolean,
  statePersistenceEnabled: boolean,
): string[] {
  return [
    'composeRuntimeCapabilityExecutor',
    ...(barcodeScannerEnabled ? ['createComponentRegistry'] : []),
    'createRuntimeApiCapabilityExecutor',
    ...(statePersistenceEnabled ? [] : ['createRuntimeMemoryStateAdapter']),
    'ManifestProvider',
    'type RuntimeApiOperationTransport',
    ...(authEnabled ? ['type RuntimeCapabilityExecutor'] : []),
    'RuntimeRendererConfigProvider',
    'type RuntimeResolveNodePropsArgs',
  ];
}
