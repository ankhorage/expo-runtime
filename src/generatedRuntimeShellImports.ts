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
  zoraComponentImports: string,
): readonly string[] {
  const runtimeBindings = createRuntimeBindings(authEnabled, barcodeScannerEnabled);
  return [
    CAPABILITY_BRIDGE_IMPORT,
    "import { createLocalRuntimeOperationTransport } from '@ankhorage/expo-runtime/local-operation-transport';",
    "import { ExpoRuntimeProviders } from '@ankhorage/expo-runtime/providers';",
    ...(deviceAuthenticationEnabled
      ? [
          "import { ExpoDeviceAuthenticationProvider, type ExpoDeviceAuthenticationLockedContentProps } from '@ankhorage/expo-runtime/device-authentication';",
        ]
      : []),
    `import {\n${runtimeBindings.map((binding) => `  ${binding},`).join('\n')}\n} from '@ankhorage/runtime';`,
    "import { createZoraComponentRegistry } from '@ankhorage/zora/registry';",
    "import { ZoraProvider } from '@ankhorage/zora';",
    "import { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';",
    "import { useGlobalSearchParams, usePathname, useRouter } from 'expo-router';",
    "import { StatusBar } from 'expo-status-bar';",
    "import type { ReactNode } from 'react';",
    protectedSessionEnabled
      ? "import { useEffect, useMemo, useRef, useState } from 'react';"
      : "import { useMemo } from 'react';",
    protectedSessionEnabled
      ? "import { AppState, Platform, Pressable, Text, useColorScheme, View } from 'react-native';"
      : deviceAuthenticationEnabled
        ? "import { Pressable, Text, useColorScheme, View } from 'react-native';"
        : "import { useColorScheme } from 'react-native';",
    "import runtimeManifest from '../ankh.manifest';",
    ...(barcodeScannerEnabled
      ? ["import { ExpoBarcodeScannerAdapter } from '@ankhorage/expo-runtime/barcode-scanner';"]
      : []),
    ...(authEnabled
      ? [
          `import {
  readAuthenticatedMediaResponseAsync,
  serializeUploadAssetInputAsync,
} from '@ankhorage/expo-runtime/upload-asset';`,
          protectedSessionEnabled
            ? "import { clearProtectedSessionAsync, optInProtectedSessionAsync, optOutProtectedSessionAsync, restoreProtectedSessionAsync, runtimeAuthPort, suspendProtectedSessionAsync } from './runtimeAuth';"
            : "import { runtimeAuthPort } from './runtimeAuth';",
        ]
      : []),
    ...(zoraComponentImports.length === 0 ? [] : zoraComponentImports.split('\n')),
  ];
}

/*** Select the Runtime bindings referenced by the generated shell's chosen optional capabilities. */
function createRuntimeBindings(authEnabled: boolean, barcodeScannerEnabled: boolean): string[] {
  return [
    'composeRuntimeCapabilityExecutor',
    ...(barcodeScannerEnabled ? ['createComponentRegistry'] : []),
    'createRuntimeApiCapabilityExecutor',
    'createRuntimeMemoryStateAdapter',
    'ManifestProvider',
    'type RuntimeApiOperationTransport',
    ...(authEnabled ? ['type RuntimeCapabilityExecutor'] : []),
    'RuntimeRendererConfigProvider',
    'type RuntimeResolveNodePropsArgs',
  ];
}
