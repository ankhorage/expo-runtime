const GENERATED_RUNTIME_SHELL_BINDING_NAMES = [
  'createExpoRuntimeEventCapabilityResolver',
  'createExpoRuntimeNavigationExecutor',
  'createExpoRuntimeRouterAdapter',
  'parseExpoRuntimeRouteParams',
  'resolveExpoRuntimeRouteContext',
  'createLocalRuntimeOperationTransport',
  'readAuthenticatedMediaResponseAsync',
  'serializeUploadAssetInputAsync',
  'ExpoRuntimeProviders',
  'composeRuntimeCapabilityExecutor',
  'createRuntimeApiCapabilityExecutor',
  'createRuntimeMemoryStateAdapter',
  'ManifestProvider',
  'RuntimeApiOperationTransport',
  'RuntimeCapabilityExecutor',
  'RuntimeRendererConfigProvider',
  'createZoraComponentRegistry',
  'ZoraProvider',
  'ZORA_COMPONENT_META',
  'useGlobalSearchParams',
  'usePathname',
  'useRouter',
  'ReactNode',
  'useMemo',
  'runtimeManifest',
  'manifest',
  'runtimeComponentRegistry',
  'resolveEventCapability',
  'localRuntimeOperationTransport',
  'createUnavailableRuntimeOperationTransport',
  'createGeneratedRuntimeOperationTransport',
  'useGeneratedRuntimeConfig',
  'useGeneratedRuntimeCapabilityExecutor',
  'useGeneratedRuntimeRouteContext',
  'GeneratedRuntimeShell',
] as const;

/*** List bindings emitted by the Runtime shell before composing application-owned component imports. */
export function createGeneratedRuntimeShellBindingNames(
  authEnabled: boolean,
  barcodeScannerEnabled: boolean,
): ReadonlySet<string> {
  return new Set([
    ...GENERATED_RUNTIME_SHELL_BINDING_NAMES,
    ...(authEnabled ? ['runtimeAuthPort'] : []),
    ...(barcodeScannerEnabled ? ['ExpoBarcodeScannerAdapter', 'createComponentRegistry'] : []),
  ]);
}
