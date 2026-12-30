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

## ExpoAuthoringLiveConfiguration

Kind: `type`
Module: `src/types/expoAuthoringRouteDelivery.ts`
Source: `src/types/expoAuthoringRouteDelivery.ts:106:1`

Accept the live Templates configuration that supplies canonical screens and binding definitions.

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| dataBindings | property | `ComponentDataBindingRegistry` | yes |  |
| manifestMutationCapabilities | property | `readonly string[] \| undefined` | no |  |
| routes | property | `readonly ExpoAuthoringRoute[]` | yes |  |
| screens | property | `Readonly<Record<string, UiNode \| undefined>>` | yes |  |

## ExpoAuthoringProjectRevision

Kind: `type`
Module: `src/types/expoAuthoringRouteDelivery.ts`
Source: `src/types/expoAuthoringRouteDelivery.ts:60:1`

Identify the host-owned project revision whose live authoring state is rendered.

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| projectId | property | `string` | yes |  |
| revisionId | property | `string` | yes |  |

## ExpoAuthoringResolvedRoute

Kind: `type`
Module: `src/types/expoAuthoringRouteDelivery.ts`
Source: `src/types/expoAuthoringRouteDelivery.ts:43:1`

Preserve Navigator's published route result without adding Navigator as an Expo Runtime dependency.

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| expoRouterPath | property | `string` | yes |  |
| id | property | `string` | yes |  |
| parameters | property | `{ readonly path: readonly ExpoAuthoringRouteParameter[]; readonly query: readonly ExpoAuthoringRouteParameter[]; }` | yes |  |
| pathname | property | `string` | yes |  |

## ExpoAuthoringRouteConfiguration

Kind: `type`
Module: `src/types/expoAuthoringRouteDelivery.ts`
Source: `src/types/expoAuthoringRouteDelivery.ts:23:1`

Accept the serializable route and screen values returned by Templates' canonical authoring configuration.

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| routes | property | `readonly ExpoAuthoringRoute[]` | yes |  |
| screens | property | `Readonly<Record<string, UiNode \| undefined>>` | yes |  |

## ExpoAuthoringRouteDelivery

Kind: `unknown`
Module: `src/types/expoAuthoringRouteDelivery.ts`
Source: `src/types/expoAuthoringRouteDelivery.ts:102:1`

Distinguish live host routes that Runtime can render from routes that their owners have withheld.

## ExpoAuthoringRouteDeliveryAvailable

Kind: `type`
Module: `src/types/expoAuthoringRouteDelivery.ts`
Source: `src/types/expoAuthoringRouteDelivery.ts:84:1`

Record the live RuntimeScreen inputs for a host route that remains available.

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| manifest | property | `AppManifest` | yes |  |
| rendererConfig | property | `RuntimeRendererConfig` | yes |  |
| route | property | `ExpoAuthoringResolvedRoute` | yes |  |
| routeParameters | property | `Readonly<Record<string, string \| readonly string[] \| undefined>>` | yes |  |
| screen | property | `ScreenSpec` | yes |  |
| stateAdapter | property | `StateAdapter \| undefined` | no |  |
| status | property | `"available"` | yes |  |

## ExpoAuthoringRouteDeliveryUnavailable

Kind: `type`
Module: `src/types/expoAuthoringRouteDelivery.ts`
Source: `src/types/expoAuthoringRouteDelivery.ts:95:1`

Preserve an unavailable owner route or missing host authority as an explicit non-renderable result.

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| reason | property | `string` | yes |  |
| route | property | `ExpoAuthoringResolvedRoute` | yes |  |
| status | property | `"unavailable"` | yes |  |

## ExpoAuthoringRouteFile

Kind: `type`
Module: `src/types/expoAuthoringRouteDelivery.ts`
Source: `src/types/expoAuthoringRouteDelivery.ts:36:1`

Record one deterministic Expo Router file generated from a canonical manifest-ready Authoring route.

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| relativePath | property | `string` | yes |  |
| route | property | `ExpoAuthoringRoute` | yes |  |
| source | property | `string` | yes |  |

## ExpoAuthoringRouteHost

Kind: `type`
Module: `src/types/expoAuthoringRouteDelivery.ts`
Source: `src/types/expoAuthoringRouteDelivery.ts:71:1`

Supply host-scoped live state to one authoring route without making it build-time data.

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| capabilityExecutor | property | `RuntimeCapabilityExecutor \| undefined` | no |  |
| componentRegistry | property | `Readonly<Record<string, import("react").ElementType<any, keyof import("react").JSX.IntrinsicElements>>>` | yes |  |
| manifest | property | `AppManifest` | yes |  |
| projectRevision | property | `ExpoAuthoringProjectRevision` | yes |  |
| rendererConfig | property | `RuntimeRendererConfig \| undefined` | no |  |
| route | property | `ExpoAuthoringResolvedRoute` | yes |  |
| routeParameters | property | `Readonly<Record<string, string \| readonly string[] \| undefined>>` | yes |  |
| selectedNodes | property | `Readonly<Record<string, UiNode \| undefined>>` | yes |  |
| stateAdapter | property | `StateAdapter \| undefined` | no |  |

## ExpoAuthoringRouteParameter

Kind: `type`
Module: `src/types/expoAuthoringRouteDelivery.ts`
Source: `src/types/expoAuthoringRouteDelivery.ts:54:1`

Describe one Navigator-declared path or query parameter after the host has resolved the route.

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| location | property | `"path" \| "query"` | yes |  |
| name | property | `string` | yes |  |

## ExpoAuthoringRouteParameters

Kind: `unknown`
Module: `src/types/expoAuthoringRouteDelivery.ts`
Source: `src/types/expoAuthoringRouteDelivery.ts:66:1`

Supply the observed router values separately from Navigator's declared route metadata.

## ExpoAuthoringRoutePlanning

Kind: `type`
Module: `src/features/navigation/getExpoAuthoringRoutePlanning.ts`
Source: `src/features/navigation/getExpoAuthoringRoutePlanning.ts:6:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| route | property | `ExpoAuthoringRoute` | yes |  |
| status | property | `"unavailable" \| "manifest-ready"` | yes |  |

## ExpoAuthoringRouteRuntime

Kind: `type`
Module: `src/types/expoAuthoringRouteDelivery.ts`
Source: `src/types/expoAuthoringRouteDelivery.ts:29:1`

Identify the host-owned modules that compose generated Authoring routes with the normal Runtime renderer.

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| componentRegistryExportName | property | `string` | yes |  |
| componentRegistryModuleSpecifier | property | `string` | yes |  |
| manifestModuleSpecifier | property | `string` | yes |  |

## ExpoAuthoringRouteScreen

Kind: `function`
Module: `src/features/navigation/ExpoAuthoringRouteScreen.tsx`
Source: `src/features/navigation/ExpoAuthoringRouteScreen.tsx:6:1`

Render an available live authoring route through Runtime's ordinary screen and renderer configuration path.

### Signatures

- `({
  delivery,
}: { readonly delivery: ExpoAuthoringRouteDeliveryAvailable; }) => import("react").JSX.Element`
  - {
  delivery,
}: `{ readonly delivery: ExpoAuthoringRouteDeliveryAvailable; }`
  - returns: `import("react").JSX.Element`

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

## ExpoPlatform

Kind: `unknown`
Module: `src/platform.ts`
Source: `src/platform.ts:107:1`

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
Source: `src/expoRuntimePlanningMetadata.ts:13:1`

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
Source: `src/generatedAppScaffold.ts:52:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| files | property | `readonly ExpoRuntimeGeneratedAppScaffoldFile[]` | yes |  |

## ExpoRuntimeGeneratedAppScaffoldFile

Kind: `type`
Module: `src/generatedAppScaffold.ts`
Source: `src/generatedAppScaffold.ts:23:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| relativePath | property | `"app.config.ts" \| "expo-env.d.ts" \| "package.json" \| "src/generated/runtimeAuth.native.ts" \| "src/generated/runtimeAuth.ts" \| "src/generated/runtimeAuth.web.ts" \| "src/generated/runtimeMapMarkerImages.native.ts" \| "src/generated/runtimeMapMarkerImages.ts" \| "src/generated/runtimeMapMarkerImages.web.ts" \| "src/generated/runtimeNavigatorGuards.ts" \| "src/generated/runtimeShell.tsx" \| "tsconfig.json"` | yes |  |
| source | property | `string` | yes |  |

## ExpoRuntimeGeneratedAppScaffoldOptions

Kind: `type`
Module: `src/generatedAppScaffold.ts`
Source: `src/generatedAppScaffold.ts:41:1`

Select the manifest environment whose Auth provider the generated client composes.

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| applicationBindingContext | property | `ExpoRuntimeGeneratedAppBindingContextEntry \| undefined` | no | Derives the Runtime binding context from the shared application state, so manifest `context.*`
bindings follow the declared state paths. |
| applicationCapabilityExecutor | property | `ExpoRuntimeGeneratedAppCapabilityExecutorEntry \| undefined` | no | Executes the capabilities that Runtime, navigation, API operations and Auth do not own. |
| componentRegistryEntries | property | `readonly ExpoRuntimeGeneratedAppComponentRegistryEntry[] \| undefined` | no |  |
| environment | property | `string \| undefined` | no |  |
| operationInvalidationSubscription | property | `ExpoRuntimeOperationInvalidationTarget \| undefined` | no | Subscribe the generated Runtime shell to one declared internal API's invalidation stream.
Ignored unless the shell has a route to it: the local host, or a configured Auth provider. |
| sameOriginInternalApiIds | property | `readonly string[] \| undefined` | no | Declared internal APIs that the page's own origin serves. On web their operations use the browser
cookie session; other platforms and APIs keep their configured route. |

## ExpoRuntimeGeneratedAppSourceDiagnostic

Kind: `type`
Module: `src/generatedAppSources.ts`
Source: `src/generatedAppSources.ts:32:1`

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
Source: `src/generatedAppSources.ts:27:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| relativePath | property | `string` | yes |  |
| source | property | `string` | yes |  |

## ExpoRuntimeGeneratedAppSources

Kind: `type`
Module: `src/generatedAppSources.ts`
Source: `src/generatedAppSources.ts:40:1`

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

## ExpoRuntimeOperationInvalidationTarget

Kind: `type`
Module: `src/types/operationInvalidation.ts`
Source: `src/types/operationInvalidation.ts:2:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| apiId | property | `string` | yes |  |
| operationId | property | `string` | yes |  |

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
Source: `src/resolveExpoRuntimePlan.ts:50:1`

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
| providers | property | `readonly ExpoRuntimeProviderId[]` | yes |  |
| runtimeAdapters | property | `readonly "ExpoBarcodeScannerAdapter"[]` | yes |  |
| usesExpoRuntimeRegistry | property | `boolean` | yes |  |

## ExpoRuntimeProviderId

Kind: `unknown`
Module: `src/expoRuntimePlanningMetadata.ts`
Source: `src/expoRuntimePlanningMetadata.ts:12:1`

## ExpoRuntimeRouteResolution

Kind: `type`
Module: `src/types/expoRuntimeRoute.ts`
Source: `src/types/expoRuntimeRoute.ts:1:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| resolvedPath | property | `string` | yes |  |
| unusedParams | property | `Record<string, string \| number>` | yes |  |

## GENERATED_APP_SCREEN_SOURCE_DEPENDENCIES

Kind: `value`
Module: `src/generatedAppSources.ts`
Source: `src/generatedAppSources.ts:25:14`

## getExpoAuthoringRouteFiles

Kind: `function`
Module: `src/features/navigation/getExpoAuthoringRouteFiles.ts`
Source: `src/features/navigation/getExpoAuthoringRouteFiles.ts:15:1`

Generate Expo Router files only for canonical manifest-ready screens supplied by the host.

### Signatures

- `(configuration: ExpoAuthoringRouteConfiguration, runtime: ExpoAuthoringRouteRuntime) => readonly ExpoAuthoringRouteFile[]`
  - configuration: `ExpoAuthoringRouteConfiguration`
  - runtime: `ExpoAuthoringRouteRuntime`
  - returns: `readonly ExpoAuthoringRouteFile[]`

## getExpoAuthoringRoutePlanning

Kind: `function`
Module: `src/features/navigation/getExpoAuthoringRoutePlanning.ts`
Source: `src/features/navigation/getExpoAuthoringRoutePlanning.ts:12:1`

Describe the host-supplied canonical Authoring route catalogue without inventing unavailable screens.

### Signatures

- `(configuration: ExpoAuthoringRouteConfiguration) => readonly ExpoAuthoringRoutePlanning[]`
  - configuration: `ExpoAuthoringRouteConfiguration`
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

## resolveExpoAuthoringRouteDelivery

Kind: `function`
Module: `src/features/navigation/resolveExpoAuthoringRouteDelivery.ts`
Source: `src/features/navigation/resolveExpoAuthoringRouteDelivery.ts:11:1`

Resolve injected Navigator metadata and host-owned live state into one ordinary RuntimeScreen delivery.

### Signatures

- `(configuration: ExpoAuthoringLiveConfiguration, host: ExpoAuthoringRouteHost) => ExpoAuthoringRouteDelivery`
  - configuration: `ExpoAuthoringLiveConfiguration`
  - host: `ExpoAuthoringRouteHost`
  - returns: `ExpoAuthoringRouteDelivery`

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
Source: `src/generatedAppScaffold.ts:57:1`

Emit the Runtime-owned files needed to finish a generated Expo application without writing to disk.

### Signatures

- `(manifest: Pick<AppManifest, "metadata"> & Partial<Pick<AppManifest, "deviceAuthentication" | "infra" | "localStores" | "screens">>, runtimePlan: ExpoRuntimePlan | undefined, options?: ExpoRuntimeGeneratedAppScaffoldOptions) => ExpoRuntimeGeneratedAppScaffold`
  - manifest: `Pick<AppManifest, "metadata"> & Partial<Pick<AppManifest, "deviceAuthentication" | "infra" | "localStores" | "screens">>`
  - options: `ExpoRuntimeGeneratedAppScaffoldOptions` (optional)
  - runtimePlan: `ExpoRuntimePlan | undefined`
  - returns: `ExpoRuntimeGeneratedAppScaffold`

## resolveExpoRuntimeGeneratedAppSources

Kind: `function`
Module: `src/generatedAppSources.ts`
Source: `src/generatedAppSources.ts:61:1`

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
Source: `src/generatedAppSources.ts:46:1`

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
