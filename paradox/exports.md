# Public API

## BARCODE_SCANNER_TYPES

Kind: `value`
Module: `src/barcodeScanRuntime.ts`
Source: `src/barcodeScanRuntime.ts:6:14`

## ComponentRegistry

Kind: `unknown`
Module: `src/componentRegistry.ts`
Source: `src/componentRegistry.ts:3:1`

## createComponentRegistry

Kind: `function`
Module: `src/componentRegistry.ts`
Source: `src/componentRegistry.ts:5:1`

### Signatures

- `(registries?: readonly ComponentRegistry[]) => ComponentRegistry`
  - registries: `readonly ComponentRegistry[]` (optional)
  - returns: `ComponentRegistry`

## createExpoBundledMediaResolver

Kind: `function`
Module: `src/bundledMediaResolver.ts`
Source: `src/bundledMediaResolver.ts:17:1`

### Signatures

- `(registry: Readonly<Record<string, import("react-native").ImageSource>>) => ExpoBundledMediaResolver`
  - registry: `Readonly<Record<string, import("react-native").ImageSource>>`
  - returns: `ExpoBundledMediaResolver`

## createExpoRuntimeEventCapabilityResolver

Kind: `function`
Module: `src/features/capabilities/createExpoRuntimeEventCapabilityResolver.ts`
Source: `src/features/capabilities/createExpoRuntimeEventCapabilityResolver.ts:6:1`

Bind the Runtime event resolver to the supplied ZORA component metadata.

### Signatures

- `(metadata: Readonly<Record<string, import("@ankhorage/zora").ZoraComponentMeta>>) => RuntimeEventCapabilityResolver`
  - metadata: `Readonly<Record<string, import("@ankhorage/zora").ZoraComponentMeta>>`
  - returns: `RuntimeEventCapabilityResolver`

## createExpoRuntimeRegistry

Kind: `function`
Module: `src/createExpoRuntimeRegistry.tsx`
Source: `src/createExpoRuntimeRegistry.tsx:12:1`

### Signatures

- `(baseRegistry: ComponentRegistry) => ComponentRegistry`
  - baseRegistry: `ComponentRegistry`
  - returns: `ComponentRegistry`

## ExecuteExpoRuntimeCapabilityArgs

Kind: `type`
Module: `src/types/expoRuntimeCapability.ts`
Source: `src/types/expoRuntimeCapability.ts:32:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| alertImpl | property | `((message: string) => void) \| undefined` | no |  |
| capability | property | `unknown` | yes |  |
| capabilityHandlers | property | `readonly ExpoRuntimeCapabilityHandler[] \| undefined` | no |  |
| input | property | `unknown` | no |  |

## executeExpoRuntimeCapabilityAsync

Kind: `function`
Module: `src/features/capabilities/executeExpoRuntimeCapabilityAsync.ts`
Source: `src/features/capabilities/executeExpoRuntimeCapabilityAsync.ts:13:1`

Execute an Expo-owned capability or delegate another canonical capability to its runtime handler.

### Signatures

- `(args: ExecuteExpoRuntimeCapabilityArgs) => Promise<ExpoRuntimeCapabilityExecutionResult>`
  - args: `ExecuteExpoRuntimeCapabilityArgs`
  - returns: `Promise<ExpoRuntimeCapabilityExecutionResult>`

## EXPO_PLATFORM

Kind: `value`
Module: `src/platform.ts`
Source: `src/platform.ts:17:14`

## ExpoAuthoringRouteFile

Kind: `type`
Module: `src/types/expoAuthoringRouteDelivery.ts`
Source: `src/types/expoAuthoringRouteDelivery.ts:15:1`

Record one deterministic Expo Router file without performing filesystem I/O.

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| relativePath | property | `string` | yes |  |
| route | property | `AuthoringRouteDeliveryDefinition` | yes |  |
| source | property | `string` | yes |  |

## ExpoAuthoringRouteHostPort

Kind: `type`
Module: `src/types/expoAuthoringRouteDelivery.ts`
Source: `src/types/expoAuthoringRouteDelivery.ts:4:1`

Describe the host-owned props factory that composes one portable Authoring screen.

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| getPropsExportName | property | `string` | yes |  |
| moduleSpecifier | property | `string` | yes |  |

## ExpoAuthoringRouteHostPorts

Kind: `unknown`
Module: `src/types/expoAuthoringRouteDelivery.ts`
Source: `src/types/expoAuthoringRouteDelivery.ts:10:1`

Supply every host composition port needed by the available Authoring screen routes.

## ExpoAuthoringRoutePlanning

Kind: `type`
Module: `src/features/navigation/getExpoAuthoringRoutePlanning.ts`
Source: `src/features/navigation/getExpoAuthoringRoutePlanning.ts:6:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| route | property | `AuthoringRouteDeliveryDefinition` | yes |  |
| status | property | `"requires-host-composition" \| "unresolved"` | yes |  |

## ExpoBarcodeScannerAdapter

Kind: `function`
Module: `src/ExpoBarcodeScannerAdapter.tsx`
Source: `src/ExpoBarcodeScannerAdapter.tsx:20:1`

Renders the ZORA scanner surface with Expo Camera and its native scan callback.

### Signatures

- `(props: ExpoBarcodeScannerAdapterProps) => React.JSX.Element`
  - props: `ExpoBarcodeScannerAdapterProps`
  - returns: `React.JSX.Element`

## ExpoBarcodeScannerAdapterProps

Kind: `type`
Module: `src/ExpoBarcodeScannerAdapter.tsx`
Source: `src/ExpoBarcodeScannerAdapter.tsx:15:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| camera | property | `React.ReactNode` | no |  |
| children | property | `React.ReactNode` | no |  |
| cornerLabel | property | `React.ReactNode` | no |  |
| deniedPermissionLabel | property | `ZoraButtonLabel \| undefined` | no |  |
| description | property | `React.ReactNode` | no |  |
| interactionPolicy | property | `InteractionPolicy \| undefined` | no |  |
| inverted | property | `boolean \| undefined` | no |  |
| manualEntryLabel | property | `ZoraButtonLabel \| undefined` | no |  |
| mode | property | `ZoraThemeMode \| undefined` | no |  |
| onBarcodeScanned | property | `((scanningResult: import("expo-camera").BarcodeScanningResult) => void) \| undefined` | no |  |
| onManualEntry | property | `(() => Promise<void> \| void) \| undefined` | no |  |
| onRequestPermission | property | `(() => Promise<void> \| void) \| undefined` | no |  |
| overlayDescription | property | `React.ReactNode` | no |  |
| overlayTitle | property | `React.ReactNode` | no |  |
| permissionStatus | property | `CameraPermissionStatus` | yes |  |
| requestPermissionLabel | property | `ZoraButtonLabel \| undefined` | no |  |
| testID | property | `string \| undefined` | no |  |
| themeId | property | `string \| undefined` | no |  |
| title | property | `React.ReactNode` | no |  |

## ExpoBundledMediaRegistry

Kind: `unknown`
Module: `src/bundledMediaResolver.ts`
Source: `src/bundledMediaResolver.ts:7:1`

## ExpoBundledMediaRegistrySourceEntry

Kind: `type`
Module: `src/bundledMediaRegistrySource.ts`
Source: `src/bundledMediaRegistrySource.ts:1:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| path | property | `string` | yes |  |
| requirePath | property | `string` | yes |  |

## ExpoBundledMediaResolver

Kind: `unknown`
Module: `src/bundledMediaResolver.ts`
Source: `src/bundledMediaResolver.ts:13:1`

## ExpoBundledMediaResolverArgs

Kind: `type`
Module: `src/bundledMediaResolver.ts`
Source: `src/bundledMediaResolver.ts:9:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| asset | property | `MediaAsset` | yes |  |

## ExpoBundledMediaValue

Kind: `unknown`
Module: `src/bundledMediaResolver.ts`
Source: `src/bundledMediaResolver.ts:5:1`

## ExpoClipboardWriterProvider

Kind: `function`
Module: `src/ExpoClipboardWriterProvider.tsx`
Source: `src/ExpoClipboardWriterProvider.tsx:18:1`

Installs Expo Clipboard as the native host writer for Runtime consumers.

### Signatures

- `(props: { readonly children: React.ReactNode; }) => React.JSX.Element`
  - props: `{ readonly children: React.ReactNode; }`
  - returns: `React.JSX.Element`

## ExpoPlatform

Kind: `unknown`
Module: `src/platform.ts`
Source: `src/platform.ts:105:1`

## ExpoPlatformPackage

Kind: `type`
Module: `src/platform.ts`
Source: `src/platform.ts:1:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| name | property | `string` | yes |  |
| version | property | `string` | yes |  |

## ExpoRuntimeAdapterId

Kind: `unknown`
Module: `src/expoRuntimePlanningMetadata.ts`
Source: `src/expoRuntimePlanningMetadata.ts:16:1`

## ExpoRuntimeCapabilityDiagnostic

Kind: `type`
Module: `src/types/expoRuntimeCapability.ts`
Source: `src/types/expoRuntimeCapability.ts:20:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| code | property | `ExpoRuntimeCapabilityDiagnosticCode` | yes |  |
| message | property | `string` | yes |  |

## ExpoRuntimeCapabilityDiagnosticCode

Kind: `unknown`
Module: `src/types/expoRuntimeCapability.ts`
Source: `src/types/expoRuntimeCapability.ts:13:1`

## ExpoRuntimeCapabilityExecutionResult

Kind: `unknown`
Module: `src/types/expoRuntimeCapability.ts`
Source: `src/types/expoRuntimeCapability.ts:25:1`

## ExpoRuntimeCapabilityHandler

Kind: `type`
Module: `src/types/expoRuntimeCapability.ts`
Source: `src/types/expoRuntimeCapability.ts:8:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| capabilityId | property | ``${string}.${string}`` | yes |  |
| execute | property | `(args: ExpoRuntimeCapabilityHandlerArgs) => Promise<void> \| void` | yes |  |

## ExpoRuntimeCapabilityHandlerArgs

Kind: `type`
Module: `src/types/expoRuntimeCapability.ts`
Source: `src/types/expoRuntimeCapability.ts:3:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| capability | property | `Capability` | yes |  |
| input | property | `unknown` | yes |  |

## ExpoRuntimeConfigPluginOutput

Kind: `unknown`
Module: `src/generatedAppOutput.ts`
Source: `src/generatedAppOutput.ts:9:1`

## ExpoRuntimeDependencyMap

Kind: `unknown`
Module: `src/generatedAppOutput.ts`
Source: `src/generatedAppOutput.ts:7:1`

## ExpoRuntimeExpoProjectIdentity

Kind: `type`
Module: `src/generatedExpoProjectSources.ts`
Source: `src/generatedExpoProjectSources.ts:3:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| name | property | `string` | yes |  |
| slug | property | `string` | yes |  |
| version | property | `string` | yes |  |

## ExpoRuntimeGeneratedAppOutputPlan

Kind: `type`
Module: `src/generatedAppOutput.ts`
Source: `src/generatedAppOutput.ts:17:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| dependencies | property | `Readonly<Record<string, string>>` | yes |  |
| layoutIntegration | property | `ExpoRuntimeLayoutIntegrationPlan` | yes |  |
| native | property | `ExpoRuntimeNativeOutputPlan` | yes |  |

## ExpoRuntimeGeneratedAppScaffold

Kind: `type`
Module: `src/generatedAppScaffold.ts`
Source: `src/generatedAppScaffold.ts:34:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| files | property | `readonly ExpoRuntimeGeneratedAppScaffoldFile[]` | yes |  |

## ExpoRuntimeGeneratedAppScaffoldFile

Kind: `type`
Module: `src/generatedAppScaffold.ts`
Source: `src/generatedAppScaffold.ts:16:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| relativePath | property | `"app.config.ts" \| "expo-env.d.ts" \| "package.json" \| "src/generated/runtimeAuth.ts" \| "src/generated/runtimeShell.tsx" \| "tsconfig.json"` | yes |  |
| source | property | `string` | yes |  |

## ExpoRuntimeGeneratedAppScaffoldOptions

Kind: `type`
Module: `src/generatedAppScaffold.ts`
Source: `src/generatedAppScaffold.ts:28:1`

Select the manifest environment whose Auth provider the generated client composes.

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| componentRegistryEntries | property | `readonly ExpoRuntimeGeneratedAppComponentRegistryEntry[] \| undefined` | no |  |
| environment | property | `string \| undefined` | no |  |

## ExpoRuntimeGeneratedAppSourceDiagnostic

Kind: `type`
Module: `src/generatedAppSources.ts`
Source: `src/generatedAppSources.ts:33:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| code | property | `"invalid-bundled-media-path" \| "invalid-manifest-module-specifier" \| "missing-manifest-screen"` | yes |  |
| message | property | `string` | yes |  |
| screenId | property | `string \| undefined` | no |  |
| severity | property | `"error"` | yes |  |

## ExpoRuntimeGeneratedAppSourceFile

Kind: `type`
Module: `src/generatedAppSources.ts`
Source: `src/generatedAppSources.ts:28:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| relativePath | property | `string` | yes |  |
| source | property | `string` | yes |  |

## ExpoRuntimeGeneratedAppSources

Kind: `type`
Module: `src/generatedAppSources.ts`
Source: `src/generatedAppSources.ts:41:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| dependencies | property | `Readonly<Record<string, string>>` | yes |  |
| diagnostics | property | `readonly ExpoRuntimeGeneratedAppSourceDiagnostic[]` | yes |  |
| files | property | `readonly ExpoRuntimeGeneratedAppSourceFile[]` | yes |  |
| layoutIntegration | property | `ExpoRuntimeLayoutIntegrationPlan` | yes |  |
| native | property | `ExpoRuntimeNativeOutputPlan` | yes |  |
| navigatorBindings | property | `NavigatorGenerationBindings` | yes |  |

## ExpoRuntimeLayoutIntegrationPlan

Kind: `type`
Module: `src/layoutIntegrationPlanning.ts`
Source: `src/layoutIntegrationPlanning.ts:3:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| imports | property | `readonly string[]` | yes |  |
| moduleDeclarations | property | `readonly string[]` | yes |  |
| providerEnd | property | `readonly string[]` | yes |  |
| providerStart | property | `readonly string[]` | yes |  |

## ExpoRuntimeNativeOutputPlan

Kind: `type`
Module: `src/generatedAppOutput.ts`
Source: `src/generatedAppOutput.ts:12:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| androidPermissions | property | `readonly string[]` | yes |  |
| configPlugins | property | `readonly ExpoRuntimeConfigPluginOutput[]` | yes |  |

## ExpoRuntimePlainExpoAppScaffold

Kind: `type`
Module: `src/plainExpoAppScaffold.ts`
Source: `src/plainExpoAppScaffold.ts:12:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| files | property | `readonly ExpoRuntimePlainExpoAppScaffoldFile[]` | yes |  |

## ExpoRuntimePlainExpoAppScaffoldFile

Kind: `type`
Module: `src/plainExpoAppScaffold.ts`
Source: `src/plainExpoAppScaffold.ts:6:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| relativePath | property | `"app.config.ts" \| "expo-env.d.ts" \| "package.json" \| "tsconfig.json" \| "app/index.tsx"` | yes |  |
| source | property | `string` | yes |  |

## ExpoRuntimePlan

Kind: `type`
Module: `src/resolveExpoRuntimePlan.ts`
Source: `src/resolveExpoRuntimePlan.ts:48:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| capabilities | property | `readonly ExpoRuntimeCapabilityRequirement[]` | yes |  |
| dependencies | property | `readonly ExpoRuntimeDependency[]` | yes |  |
| diagnostics | property | `readonly ExpoRuntimeDiagnostic[]` | yes |  |
| impliedPermissions | property | `readonly ExpoRuntimePermissionRequirement[]` | yes |  |
| nativeConfig | property | `{ readonly androidPermissions: readonly string[]; readonly configHints: readonly string[]; readonly plugins: readonly ExpoRuntimeConfigPlugin[]; }` | yes |  |
| needsPermissionsProvider | property | `boolean` | yes |  |
| permissions | property | `readonly ExpoRuntimePermissionRequirement[]` | yes |  |
| providers | property | `readonly "permissions"[]` | yes |  |
| runtimeAdapters | property | `readonly "ExpoBarcodeScannerAdapter"[]` | yes |  |
| usesExpoRuntimeRegistry | property | `boolean` | yes |  |

## ExpoRuntimeProviderId

Kind: `unknown`
Module: `src/expoRuntimePlanningMetadata.ts`
Source: `src/expoRuntimePlanningMetadata.ts:15:1`

## ExpoRuntimeProviders

Kind: `function`
Module: `src/ExpoRuntimeProviders.tsx`
Source: `src/ExpoRuntimeProviders.tsx:13:1`

### Signatures

- `(props: ExpoRuntimeProvidersProps) => React.JSX.Element`
  - props: `ExpoRuntimeProvidersProps`
  - returns: `React.JSX.Element`

## ExpoRuntimeProvidersProps

Kind: `type`
Module: `src/ExpoRuntimeProviders.tsx`
Source: `src/ExpoRuntimeProviders.tsx:8:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| children | property | `React.ReactNode` | yes |  |
| providers | property | `readonly "permissions"[] \| undefined` | no |  |

## ExpoRuntimeRouteResolution

Kind: `type`
Module: `src/types/expoRuntimeRoute.ts`
Source: `src/types/expoRuntimeRoute.ts:1:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| resolvedPath | property | `string` | yes |  |
| unusedParams | property | `Record<string, string \| number>` | yes |  |

## ExpoZoraIconFontProvider

Kind: `function`
Module: `src/ExpoZoraIconFontProvider.tsx`
Source: `src/ExpoZoraIconFontProvider.tsx:7:1`

### Signatures

- `(props: ExpoZoraIconFontProviderProps) => React.JSX.Element`
  - props: `ExpoZoraIconFontProviderProps`
  - returns: `React.JSX.Element`

## ExpoZoraIconFontProviderProps

Kind: `type`
Module: `src/ExpoZoraIconFontProvider.tsx`
Source: `src/ExpoZoraIconFontProvider.tsx:3:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| children | property | `React.ReactNode` | yes |  |

## GENERATED_APP_SCREEN_SOURCE_DEPENDENCIES

Kind: `value`
Module: `src/generatedAppSources.ts`
Source: `src/generatedAppSources.ts:21:14`

## getExpoAuthoringRouteFiles

Kind: `function`
Module: `src/features/navigation/getExpoAuthoringRouteFiles.ts`
Source: `src/features/navigation/getExpoAuthoringRouteFiles.ts:13:1`

Translate available portable Authoring screens into deterministic, host-composed Expo Router files.

### Signatures

- `(routes: readonly AuthoringRouteDeliveryDefinition[], hostPorts: Readonly<Partial<Record<import("@ankhorage/studio-authoring").AnkhRouteId, ExpoAuthoringRouteHostPort>>>) => readonly ExpoAuthoringRouteFile[]`
  - hostPorts: `Readonly<Partial<Record<import("@ankhorage/studio-authoring").AnkhRouteId, ExpoAuthoringRouteHostPort>>>`
  - routes: `readonly AuthoringRouteDeliveryDefinition[]`
  - returns: `readonly ExpoAuthoringRouteFile[]`

## getExpoAuthoringRoutePlanning

Kind: `function`
Module: `src/features/navigation/getExpoAuthoringRoutePlanning.ts`
Source: `src/features/navigation/getExpoAuthoringRoutePlanning.ts:12:1`

Describe Authoring routes without generating an Expo Router module before host composition exists.

### Signatures

- `() => readonly ExpoAuthoringRoutePlanning[]`
  - returns: `readonly ExpoAuthoringRoutePlanning[]`

## getExpoBarcodeScannerViewSource

Kind: `function`
Module: `src/generatedSources.ts`
Source: `src/generatedSources.ts:7:1`

### Signatures

- `() => string`
  - returns: `string`

## getExpoBundledMediaRegistrySource

Kind: `function`
Module: `src/bundledMediaRegistrySource.ts`
Source: `src/bundledMediaRegistrySource.ts:6:1`

### Signatures

- `(entries: readonly ExpoBundledMediaRegistrySourceEntry[]) => string`
  - entries: `readonly ExpoBundledMediaRegistrySourceEntry[]`
  - returns: `string`

## mapPermissionStatusToCameraPermissionStatus

Kind: `function`
Module: `src/barcodeScanRuntime.ts`
Source: `src/barcodeScanRuntime.ts:23:1`

Maps the Permissions owner status to ZORA's documented camera UI status.

### Signatures

- `(status: PermissionStatus, isRequestingPermission: boolean) => CameraPermissionStatus`
  - isRequestingPermission: `boolean`
  - status: `PermissionStatus`
  - returns: `CameraPermissionStatus`

## resolveExpoBundledMediaAsset

Kind: `function`
Module: `src/bundledMediaResolver.ts`
Source: `src/bundledMediaResolver.ts:23:1`

### Signatures

- `(registry: Readonly<Record<string, import("react-native").ImageSource>>, asset: MediaAsset) => import("react-native").ImageSource | null`
  - asset: `MediaAsset`
  - registry: `Readonly<Record<string, import("react-native").ImageSource>>`
  - returns: `import("react-native").ImageSource | null`

## resolveExpoRuntimeConfigPluginOutput

Kind: `function`
Module: `src/generatedAppOutput.ts`
Source: `src/generatedAppOutput.ts:31:1`

### Signatures

- `(runtimePlan: ExpoRuntimePlan | undefined) => readonly ExpoRuntimeConfigPluginOutput[]`
  - runtimePlan: `ExpoRuntimePlan | undefined`
  - returns: `readonly ExpoRuntimeConfigPluginOutput[]`

## resolveExpoRuntimeDependencyMap

Kind: `function`
Module: `src/generatedAppOutput.ts`
Source: `src/generatedAppOutput.ts:23:1`

### Signatures

- `(runtimePlan: ExpoRuntimePlan | undefined) => Readonly<Record<string, string>>`
  - runtimePlan: `ExpoRuntimePlan | undefined`
  - returns: `Readonly<Record<string, string>>`

## resolveExpoRuntimeGeneratedAppOutput

Kind: `function`
Module: `src/generatedAppOutput.ts`
Source: `src/generatedAppOutput.ts:48:1`

### Signatures

- `(runtimePlan: ExpoRuntimePlan | undefined) => ExpoRuntimeGeneratedAppOutputPlan`
  - runtimePlan: `ExpoRuntimePlan | undefined`
  - returns: `ExpoRuntimeGeneratedAppOutputPlan`

## resolveExpoRuntimeGeneratedAppScaffold

Kind: `function`
Module: `src/generatedAppScaffold.ts`
Source: `src/generatedAppScaffold.ts:39:1`

Emit the Runtime-owned files needed to finish a generated Expo application without writing to disk.

### Signatures

- `(manifest: Pick<AppManifest, "metadata"> & Partial<Pick<AppManifest, "infra" | "screens">>, runtimePlan: ExpoRuntimePlan | undefined, options?: ExpoRuntimeGeneratedAppScaffoldOptions) => ExpoRuntimeGeneratedAppScaffold`
  - manifest: `Pick<AppManifest, "metadata"> & Partial<Pick<AppManifest, "infra" | "screens">>`
  - options: `ExpoRuntimeGeneratedAppScaffoldOptions` (optional)
  - runtimePlan: `ExpoRuntimePlan | undefined`
  - returns: `ExpoRuntimeGeneratedAppScaffold`

## resolveExpoRuntimeGeneratedAppSources

Kind: `function`
Module: `src/generatedAppSources.ts`
Source: `src/generatedAppSources.ts:62:1`

Emit the Runtime-owned, filesystem-independent source module and Navigator screen bindings for one manifest.

The caller owns manifest materialization and file writes. This boundary intentionally emits no Authoring
routes: unresolved `/ankh` routes remain the responsibility of their published owner.

### Signatures

- `(manifest: AppManifest, runtimePlan: ExpoRuntimePlan | undefined, options: ResolveExpoRuntimeGeneratedAppSourcesOptions) => ExpoRuntimeGeneratedAppSources`
  - manifest: `AppManifest`
  - options: `ResolveExpoRuntimeGeneratedAppSourcesOptions`
  - runtimePlan: `ExpoRuntimePlan | undefined`
  - returns: `ExpoRuntimeGeneratedAppSources`

## ResolveExpoRuntimeGeneratedAppSourcesOptions

Kind: `type`
Module: `src/generatedAppSources.ts`
Source: `src/generatedAppSources.ts:47:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| componentRegistryEntries | property | `readonly ExpoRuntimeGeneratedAppComponentRegistryEntry[] \| undefined` | no |  |
| manifestModuleSpecifier | property | `string` | yes |  |
| screenModuleSpecifier | property | `string` | yes |  |

## resolveExpoRuntimeLayoutIntegration

Kind: `function`
Module: `src/layoutIntegrationPlanning.ts`
Source: `src/layoutIntegrationPlanning.ts:10:1`

### Signatures

- `(runtimePlan: ExpoRuntimePlan | undefined) => ExpoRuntimeLayoutIntegrationPlan`
  - runtimePlan: `ExpoRuntimePlan | undefined`
  - returns: `ExpoRuntimeLayoutIntegrationPlan`

## resolveExpoRuntimeNativeOutput

Kind: `function`
Module: `src/generatedAppOutput.ts`
Source: `src/generatedAppOutput.ts:39:1`

### Signatures

- `(runtimePlan: ExpoRuntimePlan | undefined) => ExpoRuntimeNativeOutputPlan`
  - runtimePlan: `ExpoRuntimePlan | undefined`
  - returns: `ExpoRuntimeNativeOutputPlan`

## resolveExpoRuntimePlainExpoAppScaffold

Kind: `function`
Module: `src/plainExpoAppScaffold.ts`
Source: `src/plainExpoAppScaffold.ts:17:1`

Emit the complete filesystem-independent inventory for a minimal universal Expo application from its explicit name, slug, and version.

### Signatures

- `(identity: ExpoRuntimeExpoProjectIdentity) => ExpoRuntimePlainExpoAppScaffold`
  - identity: `ExpoRuntimeExpoProjectIdentity`
  - returns: `ExpoRuntimePlainExpoAppScaffold`

## resolveExpoRuntimePlan

Kind: `function`
Module: `src/resolveExpoRuntimePlan.ts`
Source: `src/resolveExpoRuntimePlan.ts:75:1`

### Signatures

- `(manifest: ExpoRuntimePlanningManifest, options?: ResolveExpoRuntimePlanOptions) => ExpoRuntimePlan`
  - manifest: `ExpoRuntimePlanningManifest`
  - options: `ResolveExpoRuntimePlanOptions` (optional)
  - returns: `ExpoRuntimePlan`

## resolveExpoRuntimeRoutePath

Kind: `function`
Module: `src/features/navigation/resolveExpoRuntimeRoutePath.ts`
Source: `src/features/navigation/resolveExpoRuntimeRoutePath.ts:4:1`

Resolve Expo Router path parameters before passing the remaining values to the router.

### Signatures

- `(pathname: string, params?: Record<string, string | number> | undefined) => ExpoRuntimeRouteResolution`
  - params: `Record<string, string | number> | undefined` (optional)
  - pathname: `string`
  - returns: `ExpoRuntimeRouteResolution`
