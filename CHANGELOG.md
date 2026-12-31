# @ankhorage/expo-runtime

## 11.13.4

### Patch Changes

- 0f5ef5a: Compose the generated manifest, renderer and binding contexts around the ZORA overlay host, so
  registered components rendered in overlays keep the manifest, shared state and renderer
  configuration. An inline `Popover` now enables the bottom-sheet host.

## 11.13.3

### Patch Changes

- b3d0ad1: Compose the generated screen navigation executor per action so generated apps pass `react-hooks/refs`.

## 11.13.2

### Patch Changes

- ca8477c: Update dependencies: `@ankhorage/contracts`.

## 11.13.1

### Patch Changes

- c8ceed6: Update dependencies: `@ankhorage/runtime`.

## 11.13.0

### Minor Changes

- 8400ebe: Enable ZORA's `bottomSheet` capability in the generated runtime shell when the manifest composes a
  responsive `Popover` (also inside `AppBar` slots), `BottomSheet`, `Select`, `DatePicker`,
  `TimePicker`, or `ColorPicker`. Such apps also get the gesture-handler root and the gesture-handler,
  Reanimated, and Worklets dependencies.

## 11.12.0

### Minor Changes

- c868d20: Generated apps now resolve `navigator.route.canGoBack` for every screen through Navigator's
  `useNavigatorBack()`, and `navigator.back` dispatched from a screen performs that same back. A
  manifest can bind `AppBar.showBack` and `AppBar.back` without further glue. Generated apps declare
  `@ankhorage/navigator` `^3.18.1`.
  Peer ranges and generated dependency floors for `@ankhorage/contracts`, `permissions`, `zora` and
  `runtime` move to the latest releases.

## 11.11.4

### Patch Changes

- 45e2a05: Update dependencies: `@ankhorage/contracts`.

## 11.11.3

### Patch Changes

- ab0c5f7: Update dependencies: `@ankhorage/contracts`.
- f0cfe28: Update dependencies: `@ankhorage/permissions`.

## 11.11.2

### Patch Changes

- 74ca0c9: Update dependencies: `@ankhorage/runtime`.

## 11.11.1

### Patch Changes

- fba69ea: Update dependencies: `@ankhorage/contracts`.

## 11.11.0

### Minor Changes

- 150f8af: Generated shells now treat the manifest theme mode as the initial mode, so theme mode toggles and
  theme settings take effect at runtime and the status bar follows the rendered mode. Add the opt-in
  `applicationBindingContext` generation option, which derives the Runtime binding context from the
  shared application state and resolves it again when a declared state path changes.

### Patch Changes

- 150f8af: Synchronize `@ankhorage/*` dependency, peer, and generated-app version floors with the latest published releases.

## 11.10.4

### Patch Changes

- b458394: Update dependencies: `@ankhorage/zora`.

## 11.10.3

### Patch Changes

- e14d972: Resolve authored per-mode Navigator navigation colors through the published ZORA theme swatch API, retaining the existing defaults for unmapped roles.

## 11.10.2

### Patch Changes

- 5bbc2a3: Update dependencies: `@ankhorage/zora`.

## 11.10.1

### Patch Changes

- 3b05ee6: Resolve the `./generated-app` declarations under `moduleResolution: "NodeNext"`, and require `@ankhorage/contracts` `^31.11.0` in generated apps, matching the package.

## 11.10.0

### Minor Changes

- 6e60d70: Add two opt-in extensions to the generated Runtime shell. `sameOriginInternalApiIds` sends the named internal APIs of a web application to the page's own origin with the browser cookie session, through the new `createSameOriginInternalRuntimeOperationTransport`. `applicationCapabilityExecutor` composes one statically imported application executor, which receives the shared `StateAdapter` and only the capabilities that Runtime and the host do not own. Generated output is unchanged without these options.

## 11.9.3

### Patch Changes

- aba003b: Update dependencies: `@ankhorage/contracts`.

## 11.9.2

### Patch Changes

- f6c67da: Require `@ankhorage/runtime` ^6.13.1 in generated applications, matching the package's own floor.
- f6c67da: Keep guarded generated applications usable: hold content until the first session check and leave the sign-in route once a session exists.

## 11.9.1

### Patch Changes

- 346c50a: Send internal operations and invalidation subscriptions of a `local` target with Auth through the authenticated host and the signed-in session. The loopback transport and its static token now serve only a `local` target without Auth.
- 93dab7f: Update dependencies: `@ankhorage/runtime`.

## 11.9.0

### Minor Changes

- b05de41: Expose reusable Navigator appearance resolvers for embedded applications and use them in generated applications.
- 1cec1d8: Enable declarative signup and session-backed Navigator guards in generated Expo applications.

### Patch Changes

- 6ef34f0: Narrow nullable Auth sessions and validate authenticated operation responses against the published serializable Runtime contract.

## 11.8.1

### Patch Changes

- 336ca9f: Align the generated Runtime dependency floor with the published package contract.

## 11.8.0

### Minor Changes

- 46d2646: Expose the AuthPort-backed runtime capability executor for embedded targets and use it in generated Expo applications.

### Patch Changes

- 46d2646: Correct generated Map marker and Runtime shell source ordering and omit an unused transport import when Auth is absent.
- 6da6a0a: Update dependencies: `@ankhorage/runtime`.

## 11.7.6

### Patch Changes

- 65dcf7c: Narrow generated Runtime shell environment values before configuring local transport and web Maps.

## 11.7.5

### Patch Changes

- 0c2d756: Require the published collection-write Contracts and Runtime support in generated Expo applications.

## 11.7.4

### Patch Changes

- f531863: Emit canonical lint-safe native map marker source.

## 11.7.3

### Patch Changes

- 936d245: Update dependencies: `@ankhorage/contracts`.

## 11.7.2

### Patch Changes

- f786576: Fix generated Expo marker-image modules and empty bundled-media registries.

## 11.7.1

### Patch Changes

- cd69e3e: Update dependencies: `@ankhorage/zora`.

## 11.7.0

### Minor Changes

- 7b03000: Add an authenticated client transport for the API invalidation SSE stream. Each accepted connection or reconnection refreshes the mounted read loaders once. Generated apps opt in with the `operationInvalidationSubscription` scaffold option, and `@ankhorage/expo-runtime/local-operation-transport` exports the local and authenticated invalidation source factories. Requires `@ankhorage/runtime` 6.10.0 or later.
- 1dbb028: Forward declared, typed `failureDetail` values from trusted internal hosts on failed local and authenticated operation results. Requires `@ankhorage/runtime` 6.10.0 and `@ankhorage/contracts` 31.5.0 or later.

## 11.6.0

### Minor Changes

- 43469c9: Execute the released `navigator.back` capability through Expo Router history, including declared fallback replacement when history is unavailable.

## 11.5.0

### Minor Changes

- 20d8de2: Route declared internal HTTP and database operations through the configured trusted host in loopback and generated authenticated transports. Preserve the external API broker for external APIs.

### Patch Changes

- f51d4e3: Preserve safe Content-Disposition filenames for authenticated binary responses.

## 11.4.0

### Minor Changes

- 42ba6d7: Forward a host code declared by an operation's `conflictError` for HTTP 409 responses, in the local and generated authenticated operation transports. HTTP 400 `validationError` handling is unchanged. Requires `@ankhorage/contracts` 31.4.0, also in generated apps.

### Patch Changes

- 42ba6d7: Require `@ankhorage/zora` `^36.9.2`, also in generated apps. `ExpoBarcodeScannerAdapter` keeps its Expo Camera `onBarcodeScanned` signature under ZORA 36.9, so existing `BarcodeScanningResult` callbacks stay valid and ZORA `BarcodeScanResult` callbacks are accepted too.

## 11.3.1

### Patch Changes

- 5d637c8: Update dependencies: `@ankhorage/zora`.

## 11.3.0

### Minor Changes

- cd358e2: Load manifest-authored native Map marker artwork through the published Expo Image host API.

## 11.2.1

### Patch Changes

- 64952a2: Update dependencies: `@ankhorage/runtime`.

## 11.2.0

### Minor Changes

- 75a494c: Export `EXPO_MEDIA_PICKER_FONT_CONTENT_TYPES` from `@ankhorage/expo-runtime/media-picker` so
  consumers can accept the picker's `application/*` font types without maintaining their own list.

## 11.1.37

### Patch Changes

- 92baa77: Raise the generated app floors for `@ankhorage/runtime` to `^6.8.16` and the runtime planning floor for `@ankhorage/permissions` to `^0.4.24` so they satisfy the package contracts.

## 11.1.36

### Patch Changes

- ffbfd9a: Update dependencies: `@ankhorage/contracts`.
- ff07da1: Update dependencies: `@ankhorage/runtime`.

## 11.1.35

### Patch Changes

- 54024d8: Raise the generated app screen source floors for `@ankhorage/contracts` to `^31.2.0` and `@ankhorage/permissions` to `^0.4.24` so they satisfy the package contracts.

## 11.1.34

### Patch Changes

- 800fb44: Update dependencies: `@ankhorage/permissions`.
- 48f5d75: Update dependencies: `@ankhorage/contracts`.

## 11.1.33

### Patch Changes

- f723c1b: Update dependencies: `@ankhorage/runtime`.

## 11.1.32

### Patch Changes

- 1e2c64f: Align generated application dependency floors with the current published Ankhorage releases and this package's dependency and peer contracts.

## 11.1.31

### Patch Changes

- 9b57284: Update dependencies: `@ankhorage/runtime`.

## 11.1.30

### Patch Changes

- 45441c5: Update dependencies: `@ankhorage/zora`.

## 11.1.29

### Patch Changes

- fbcda49: Update dependencies: `@ankhorage/contracts`.

## 11.1.28

### Patch Changes

- 6cc85f4: Update dependencies: `@ankhorage/zora`.

## 11.1.27

### Patch Changes

- 3630945: Update dependencies: `@ankhorage/contracts`.

## 11.1.26

### Patch Changes

- cdf6767: Update dependencies: `@ankhorage/zora`.

## 11.1.25

### Patch Changes

- 6ec30b7: Update dependencies: `@ankhorage/zora`.

## 11.1.24

### Patch Changes

- 881eb7f: Update dependencies: `@ankhorage/runtime`.

## 11.1.23

### Patch Changes

- ac5429d: Update dependencies: `@ankhorage/runtime`.

## 11.1.22

### Patch Changes

- 4b8e76a: Update dependencies: `@ankhorage/contracts`.

## 11.1.21

### Patch Changes

- 0ea3031: Update dependencies: `@ankhorage/zora`.

## 11.1.20

### Patch Changes

- 3cb28da: Update dependencies: `@ankhorage/runtime`.

## 11.1.19

### Patch Changes

- df73156: Update dependencies: `@ankhorage/contracts`.

## 11.1.18

### Patch Changes

- f37d9eb: Update dependencies: `@ankhorage/zora`.

## 11.1.17

### Patch Changes

- 795b956: Update dependencies: `@ankhorage/runtime`.

## 11.1.16

### Patch Changes

- 19771a8: Update dependencies: `@ankhorage/contracts`.
- e64035e: Update dependencies: `@ankhorage/permissions`.

## 11.1.15

### Patch Changes

- a319ef4: Update dependencies: `@ankhorage/runtime`.

## 11.1.14

### Patch Changes

- 1b1415f: Update dependencies: `@ankhorage/runtime`.

## 11.1.13

### Patch Changes

- 7d9c9b3: Update dependencies: `@ankhorage/runtime`.

## 11.1.12

### Patch Changes

- 8d50553: Update dependencies: `@ankhorage/contracts`.
- 627c972: Forward host validation codes from the local and generated authenticated operation transports for
  HTTP 400 responses when the code is listed in the operation's `validationError`. All other failures
  keep the generic diagnostic. Requires `@ankhorage/contracts` 29.27.0, also in generated apps.

## 11.1.11

### Patch Changes

- 9b62299: Register the ZORA `ColorPicker` entrypoint so generated applications import it from `@ankhorage/zora/color` when a manifest selects it.

## 11.1.10

### Patch Changes

- 32fec6b: Update dependencies: `@ankhorage/runtime`.

## 11.1.9

### Patch Changes

- 5967a25: Register the ZORA `Carousel` entrypoint, sync the Expo SDK 58 platform to `expo` 58.1.5 and its bundled module patches, and raise the generated-app `@ankhorage/expo-runtime` floor to `^11.1.8`.

## 11.1.8

### Patch Changes

- 246cd10: Update dependencies: `@ankhorage/runtime`.

## 11.1.7

### Patch Changes

- d8da3e5: Update dependencies: `@ankhorage/zora`.

## 11.1.6

### Patch Changes

- ece47ad: Update dependencies: `@ankhorage/zora`.

## 11.1.5

### Patch Changes

- ed020dd: Update dependencies: `@ankhorage/runtime`.

## 11.1.4

### Patch Changes

- 5f14daa: Update dependencies: `@ankhorage/permissions`.

## 11.1.3

### Patch Changes

- 7a1f365: Update dependencies: `@ankhorage/runtime`.

## 11.1.2

### Patch Changes

- 666efeb: Update dependencies: `@ankhorage/contracts`.

## 11.1.1

### Patch Changes

- 70936c8: Match live authoring route declarations with Navigator-resolved Expo Router pathnames.

## 11.1.0

### Minor Changes

- adf383d: Expose a live host route-delivery boundary for manifest authoring screens without serializing project state into generated applications.

## 11.0.4

### Patch Changes

- a35b7ef: Keep the SDK 58 static-web development graph aligned with Expo Router and Metro Runtime.

## 11.0.3

### Patch Changes

- 2e651f1: Update dependencies: `@ankhorage/runtime`.

## 11.0.2

### Patch Changes

- bf64a75: Update dependencies: `@ankhorage/permissions`.

## 11.0.1

### Patch Changes

- b5f28e6: Update dependencies: `@ankhorage/contracts`.

## 11.0.0

### Major Changes

- a00ea00: Replace Studio Authoring route delivery with canonical Templates manifest authoring configuration.

### Patch Changes

- 9de6262: Update dependencies: `@ankhorage/zora`.

## 10.7.22

### Patch Changes

- b23ce24: Preserve explicitly selected state-persistence paths and generate lint-compliant unavailable-adapter handling.

## 10.7.21

### Patch Changes

- dd218ef: Update dependencies: `@ankhorage/runtime`.

## 10.7.20

### Patch Changes

- 40f897d: Update dependencies: `@ankhorage/runtime`.

## 10.7.19

### Patch Changes

- 2464118: Update dependencies: `@ankhorage/contracts`.

## 10.7.18

### Patch Changes

- 3e9541e: Update dependencies: `@ankhorage/zora`.

## 10.7.17

### Patch Changes

- 4899d57: Update dependencies: `@ankhorage/runtime`.

## 10.7.16

### Patch Changes

- 86d5f9c: Update dependencies: `@ankhorage/permissions`.

## 10.7.15

### Patch Changes

- 7cfbd3e: Update dependencies: `@ankhorage/contracts`.

## 10.7.14

### Patch Changes

- 174198b: Update dependencies: `@ankhorage/zora`.

## 10.7.13

### Patch Changes

- bc675b7: Update dependencies: `@ankhorage/permissions`.

## 10.7.12

### Patch Changes

- d3fd73d: Update dependencies: `@ankhorage/contracts`.

## 10.7.11

### Patch Changes

- 815a31d: Update dependencies: `@ankhorage/runtime`.

## 10.7.10

### Patch Changes

- c350279: Update dependencies: `@ankhorage/runtime`.

## 10.7.9

### Patch Changes

- 71e6858: Update dependencies: `@ankhorage/contracts`.

## 10.7.8

### Patch Changes

- b405cbb: Update dependencies: `@ankhorage/zora`.

## 10.7.7

### Patch Changes

- 30f6ac0: Update dependencies: `@ankhorage/structure`.

## 10.7.6

### Patch Changes

- 0080358: Update dependencies: `@ankhorage/runtime`.

## 10.7.5

### Patch Changes

- 9c6db35: Update dependencies: `@ankhorage/permissions`.

## 10.7.4

### Patch Changes

- 44b55fb: Update dependencies: `@ankhorage/zora`.

## 10.7.3

### Patch Changes

- 390406f: Update dependencies: `@ankhorage/contracts`.

## 10.7.2

### Patch Changes

- 2ff883c: Update dependencies: `@ankhorage/runtime`.

## 10.7.1

### Patch Changes

- 776615f: Update dependencies: `@ankhorage/permissions`.

## 10.7.0

### Minor Changes

- 937b8b1: Register generated manifest LineChart components through the published ZORA chart entrypoint.

## 10.6.0

### Minor Changes

- b966ed6: Compose manifest-selected Legend state persistence through declared ordinary Store providers in generated Expo Runtime applications.

## 10.5.1

### Patch Changes

- 9675989: Update dependencies: `@ankhorage/runtime`.

## 10.5.0

### Minor Changes

- 38675ff: Compose native Cognito protected sessions in generated Expo hosts.

### Patch Changes

- 929c93b: Update dependencies: `@ankhorage/contracts`.

## 10.4.12

### Patch Changes

- 45f78c4: Remove the invalid generated Runtime shell registry self-declaration.

## 10.4.11

### Patch Changes

- a196a38: Register FontGlyph from the published ZORA font-glyph entrypoint in generated applications.

## 10.4.10

### Patch Changes

- 5c79914: Update dependencies: `@ankhorage/runtime`.

## 10.4.9

### Patch Changes

- 12463f8: Update dependencies: `@ankhorage/zora`.

## 10.4.8

### Patch Changes

- 527026e: Update dependencies: `@ankhorage/contracts`.

## 10.4.7

### Patch Changes

- 5fe80f9: Emit one canonical generated ZORA component registry shared by Runtime screens and the provider shell.

## 10.4.6

### Patch Changes

- 4889124: Update dependencies: `@ankhorage/zora`.

## 10.4.5

### Patch Changes

- afcc9d3: Update dependencies: `@ankhorage/contracts`.

## 10.4.4

### Patch Changes

- 7897037: Update dependencies: `@ankhorage/runtime`.

## 10.4.3

### Patch Changes

- 5e9f087: Emit a Prettier-compliant generated Runtime shell Map node-props resolver.

## 10.4.2

### Patch Changes

- b8bb929: Update dependencies: `@ankhorage/permissions`.

## 10.4.1

### Patch Changes

- 5fdcf39: Emit canonical whitespace for optional generated Runtime shell fragments.

## 10.4.0

### Minor Changes

- 58d14a8: Compose Supabase protected sessions in generated native Expo hosts with authenticated SecureStore credentials and a credential-free account selector.

### Patch Changes

- 26fd11d: Update dependencies: `@ankhorage/zora`.

## 10.3.1

### Patch Changes

- a5fceb7: Emit canonical generated project and Runtime shell sources.

## 10.3.0

### Minor Changes

- 000d342: Add Expo native device authentication with declarative app locks and sensitive-action confirmation.

### Patch Changes

- 725bd05: Update dependencies: `@ankhorage/zora`.

## 10.2.21

### Patch Changes

- 75d057a: Update dependencies: `@ankhorage/runtime`.

## 10.2.20

### Patch Changes

- faa1062: Update dependencies: `@ankhorage/runtime`.

## 10.2.19

### Patch Changes

- af40de4: Update dependencies: `@ankhorage/permissions`.
- 46b81fb: Update dependencies: `@ankhorage/runtime`.

## 10.2.18

### Patch Changes

- f74d7d6: Emit Prettier-stable generated Runtime registry and source formatting.

## 10.2.17

### Patch Changes

- d36b99e: Update dependencies: `@ankhorage/zora`.

## 10.2.16

### Patch Changes

- fda873f: Update dependencies: `@ankhorage/contracts`.

## 10.2.15

### Patch Changes

- cf4e1e4: Update dependencies: `@ankhorage/runtime`.

## 10.2.14

### Patch Changes

- e535dc7: Update dependencies: `@ankhorage/zora`.

## 10.2.13

### Patch Changes

- 94253fb: Update dependencies: `@ankhorage/runtime`.

## 10.2.12

### Patch Changes

- 833a83a: Update dependencies: `@ankhorage/contracts`.

## 10.2.11

### Patch Changes

- fd6f854: Emit lint-clean generated Runtime shell, manifest screen, and navigator appearance sources (canonical import grouping and order, no unused optional imports, no object-injection lookups), and declare the generated application's Ankhorage dependency ranges at the published owner versions it actually requires.
- 792755f: Remove the lossy `createExpoRuntimeComponentMeta` projection and its `capability-bridge` export, and pass `ZORA_COMPONENT_META` directly to the generated Runtime renderer configuration, relying on the canonical `object` prop type published in `@ankhorage/contracts` 29.13.0. The generated application declares the corresponding minimum Ankhorage dependency ranges.

## 10.2.10

### Patch Changes

- 35c985e: Type the generated Runtime shell's node-props resolver with the published Runtime contract and pass the Runtime a portable projection of the ZORA component metadata, exported as `createExpoRuntimeComponentMeta` from `@ankhorage/expo-runtime/capability-bridge`, so regenerated shells type-check without casts.
- 2579f77: Update dependencies: `@ankhorage/zora`.

## 10.2.9

### Patch Changes

- fabf37a: Import `ZoraProvider` in the generated Runtime shell from the `@ankhorage/zora` root entrypoint. The `@ankhorage/zora/theme` entrypoint resolves to its headless Node variant under the Metro server environment, which does not export `ZoraProvider` and made Expo web SSR fail with `Element type is invalid`.

## 10.2.8

### Patch Changes

- 767ae41: Map the published ZORA components `AbsoluteView`, `AudioWaveformProgress`, `CallToActionButton`, `ChatMessageBubble`, `Chessboard`, `ChessOpeningBook`, `GameTabletop`, `PaletteIconButton`, `PlayingCardBack`, `PlayingCardHand`, `ProgressBar`, `RadioButton`, `ScannerOverlay`, and `Tooltip` to their public ZORA entrypoints, so generated Runtime shells can register them.

## 10.2.7

### Patch Changes

- 2a90ea2: Update dependencies: `@ankhorage/runtime`.

## 10.2.6

### Patch Changes

- b0ca955: Update dependencies: `@ankhorage/zora`.

## 10.2.5

### Patch Changes

- 10b88ba: Update dependencies: `@ankhorage/runtime`.

## 10.2.4

### Patch Changes

- 95cc246: Update dependencies: `@ankhorage/runtime`.

## 10.2.3

### Patch Changes

- 122e16f: Update dependencies: `@ankhorage/contracts`.

## 10.2.2

### Patch Changes

- afacb47: Update dependencies: `@ankhorage/runtime`.

## 10.2.1

### Patch Changes

- 845f090: Update dependencies: `@ankhorage/studio-authoring`.

## 10.2.0

### Minor Changes

- 8d60240: Apply the manifest `StatusBarSpec` in generated Expo apps: app-level defaults with field-wise screen overrides, `auto` resolved against the effective light or dark theme, and restoration on navigation through the native `expo-status-bar`. Web renders no status bar. Generated apps now depend on `expo-status-bar`, and `@ankhorage/expo-runtime/capability-bridge` exports `resolveExpoRuntimeStatusBar`.

## 10.1.5

### Patch Changes

- 967aac5: Update dependencies: `@ankhorage/runtime`.

## 10.1.4

### Patch Changes

- 417386a: Update dependencies: `@ankhorage/runtime`.

## 10.1.3

### Patch Changes

- 7341f33: Update dependencies: `@ankhorage/studio-authoring`.

## 10.1.2

### Patch Changes

- be81d13: Update dependencies: `@ankhorage/runtime`.

## 10.1.1

### Patch Changes

- 136f5d9: Update dependencies: `@ankhorage/contracts`.

## 10.1.0

### Minor Changes

- 9a80a11: Support declarative `UiNode` slots in generated apps: components reachable through any declared slot are included in the static ZORA registry, and the published ZORA component metadata is passed to the Runtime renderer configuration. Requires `@ankhorage/runtime` `^6.2.0`.

## 10.0.9

### Patch Changes

- 142f178: Update dependencies: `@ankhorage/runtime`.

## 10.0.8

### Patch Changes

- 338f5cf: Update dependencies: `@ankhorage/zora`.

## 10.0.7

### Patch Changes

- 41bd9f6: Update dependencies: `@ankhorage/zora`.

## 10.0.6

### Patch Changes

- dd42bbb: Update dependencies: `@ankhorage/contracts`.

## 10.0.5

### Patch Changes

- 27af54a: Update dependencies: `@ankhorage/zora`.

## 10.0.4

### Patch Changes

- 7fc34e7: Update dependencies: `@ankhorage/contracts`.

## 10.0.3

### Patch Changes

- 166b41c: Update dependencies: `@ankhorage/runtime`.

## 10.0.2

### Patch Changes

- 5d26300: Update dependencies: `@ankhorage/contracts`.

## 10.0.1

### Patch Changes

- 5180c22: Update dependencies: `@ankhorage/permissions`.

## 10.0.0

### Major Changes

- c33da7d: Remove optional-peer-backed APIs from the package root. Import scanner APIs from
  `@ankhorage/expo-runtime/barcode-scanner`, Clipboard from
  `@ankhorage/expo-runtime/clipboard`, providers from
  `@ankhorage/expo-runtime/providers`, icon-font APIs from
  `@ankhorage/expo-runtime/icon-fonts`, and `resolveExpoRuntimePlan` from
  `@ankhorage/expo-runtime/planning`. The peer-independent
  `resolveExpoRuntimeLayoutIntegration`, `ExpoRuntimeLayoutIntegrationPlan`,
  `ExpoRuntimeAdapterId`, `ExpoRuntimePlan`, and `ExpoRuntimeProviderId` remain
  available from the package root.

## 9.3.12

### Patch Changes

- f5fb2dc: Update dependencies: `@ankhorage/zora`.

## 9.3.11

### Patch Changes

- 0713520: Route declared internal APIs through the authenticated production transport while preserving the explicit local development transport.

## 9.3.10

### Patch Changes

- d18c578: Update dependencies: `@ankhorage/zora`.

## 9.3.9

### Patch Changes

- 56ac554: Update dependencies: `@ankhorage/zora`.

## 9.3.8

### Patch Changes

- cd517e5: Update dependencies: `@ankhorage/runtime`.

## 9.3.7

### Patch Changes

- 5907cbb: Update dependencies: `@ankhorage/runtime`.

## 9.3.6

### Patch Changes

- e2c13bc: Update dependencies: `@ankhorage/contracts`.

## 9.3.5

### Patch Changes

- a47a81c: Update dependencies: `@ankhorage/runtime`.

## 9.3.4

### Patch Changes

- 69ff126: Update dependencies: `@ankhorage/runtime`.

## 9.3.3

### Patch Changes

- d567915: Update dependencies: `@ankhorage/contracts`.

## 9.3.2

### Patch Changes

- d854bf4: Update dependencies: `@ankhorage/structure`.
- 8e55df3: Update dependencies: `@ankhorage/zora`.

## 9.3.1

### Patch Changes

- 576cf87: Update dependencies: `@ankhorage/zora`.

## 9.3.0

### Minor Changes

- be86e38: Register the ZORA Waveform, AudioProgress, LevelMeter, SpectrumAnalyzer and Spectrogram components in the generated static component registry through their individual entrypoints.

### Patch Changes

- b617718: Update dependencies: `@ankhorage/runtime`.
- be86e38: Update dependencies: `@ankhorage/zora`.

## 9.2.10

### Patch Changes

- 6b064ed: Update dependencies: `@ankhorage/contracts`.

## 9.2.9

### Patch Changes

- 228a4e9: Update dependencies: `@ankhorage/zora`.

## 9.2.8

### Patch Changes

- ee0745c: Update dependencies: `@ankhorage/runtime`.

## 9.2.7

### Patch Changes

- 5a74829: Update dependencies: `@ankhorage/runtime`.

## 9.2.6

### Patch Changes

- c219124: Update dependencies: `@ankhorage/contracts`.

## 9.2.5

### Patch Changes

- 6c840b6: Update dependencies: `@ankhorage/zora`.

## 9.2.4

### Patch Changes

- 56e4e4b: Inject host-owned web Map style and worker URLs through generated Runtime node props.
- a333f68: Update dependencies: `@ankhorage/zora`.

## 9.2.3

### Patch Changes

- 2201a86: Update dependencies: `@ankhorage/runtime`.

## 9.2.2

### Patch Changes

- a2d57be: Update dependencies: `@ankhorage/runtime`.

## 9.2.1

### Patch Changes

- 40f7bdf: Update dependencies: `@ankhorage/contracts`, `@ankhorage/structure`.

## 9.2.0

### Minor Changes

- 8b9587b: Add static application-owned component registry entries to generated Expo runtime sources.

## 9.1.0

### Minor Changes

- dbae8ae: Generate explicit ZORA component entrypoint imports and selected registries from AppManifest screen trees.

## 9.0.23

### Patch Changes

- d925e99: Update dependencies: `@ankhorage/zora`.

## 9.0.22

### Patch Changes

- 1feb231: Update dependencies: `@ankhorage/zora`.

## 9.0.21

### Patch Changes

- 8ba059c: Update dependencies: `@ankhorage/zora`.

## 9.0.20

### Patch Changes

- a9648f0: Update dependencies: `@ankhorage/zora`.

## 9.0.19

### Patch Changes

- f018a57: Update dependencies: `@ankhorage/zora`.

## 9.0.18

### Patch Changes

- 4c3f8f4: Update dependencies: `@ankhorage/zora`.

## 9.0.17

### Patch Changes

- 6fa9ef8: Update dependencies: `@ankhorage/runtime`.

## 9.0.16

### Patch Changes

- 3cd1b23: Update dependencies: `@ankhorage/contracts`.
- 13fe256: Update dependencies: `@ankhorage/zora`.

## 9.0.15

### Patch Changes

- 6220db0: Update dependencies: `@ankhorage/runtime`.

## 9.0.14

### Patch Changes

- 328174f: Update dependencies: `@ankhorage/zora`.

## 9.0.13

### Patch Changes

- 87c86f8: Update dependencies: `@ankhorage/zora`.

## 9.0.12

### Patch Changes

- beff4dc: Update dependencies: `@ankhorage/zora`.

## 9.0.11

### Patch Changes

- 5031b87: Update dependencies: `@ankhorage/zora`.

## 9.0.10

### Patch Changes

- 5a2f3f1: Update dependencies: `@ankhorage/zora`.

## 9.0.9

### Patch Changes

- d84516d: Update dependencies: `@ankhorage/zora`.

## 9.0.8

### Patch Changes

- 42bb565: Update dependencies: `@ankhorage/runtime`.

## 9.0.7

### Patch Changes

- 5e7423b: Update dependencies: `@ankhorage/contracts`.

## 9.0.6

### Patch Changes

- 095e444: Update dependencies: `@ankhorage/zora`.

## 9.0.5

### Patch Changes

- 79f94ad: Update dependencies: `@ankhorage/zora`.

## 9.0.4

### Patch Changes

- a0ed334: Update dependencies: `@ankhorage/zora`.

## 9.0.3

### Patch Changes

- 4be7504: Update dependencies: `@ankhorage/runtime`.

## 9.0.2

### Patch Changes

- 6e5a279: Update dependencies: `@ankhorage/contracts`.

## 9.0.1

### Patch Changes

- e283d12: Align the canonical Expo platform with Expo SDK 58.1.3 and its current native module patches while keeping the Expo, Camera and File System peer ranges compatible with previously supported SDK 58 patches.

## 9.0.0

### Major Changes

- bb5fcba: Require ZORA 29 for Expo Runtime and generated Expo applications.

## 8.0.0

### Major Changes

- 885a842: Advance the canonical Expo platform and generated application dependency contract from SDK 57 to SDK 58, React 19.3 and React Native 0.88. Permit forward patch updates within declared platform ranges and use the upstream SVG web fixes while retaining the exact native renderer baseline. Permit matching forward React and React DOM development patches independently of that baseline. Recognize the upstream SVG web fix through Expo's version-qualified recommendation exception, while checking the installed SVG version against the platform contract.

## 7.12.10

### Patch Changes

- 74ff7b7: Update dependencies: `@ankhorage/runtime`.

## 7.12.9

### Patch Changes

- 8256961: Update dependencies: `@ankhorage/runtime`.

## 7.12.8

### Patch Changes

- 4698b2e: Update dependencies: `@ankhorage/studio-authoring`.

## 7.12.7

### Patch Changes

- 582ce36: Update dependencies: `@ankhorage/permissions`.

## 7.12.6

### Patch Changes

- 746858e: Update dependencies: `@ankhorage/zora`.

## 7.12.5

### Patch Changes

- 3502c7c: Update dependencies: `@ankhorage/zora`.

## 7.12.4

### Patch Changes

- 8083135: Update dependencies: `@ankhorage/runtime`.

## 7.12.3

### Patch Changes

- 31cb3a2: Update dependencies: `@ankhorage/contracts`.

## 7.12.2

### Patch Changes

- 18b8d71: Generate active-theme navigation role and bundled branding-media resolvers for materialized applications.

## 7.12.1

### Patch Changes

- fe5dc2a: Integrate local upload serialization and authenticated binary-media delivery into declared local Runtime operations.

## 7.12.0

### Minor Changes

- b9a6fce: Add an authenticated local UploadAsset serialization boundary with browser private-media object URLs.

## 7.11.0

### Minor Changes

- 3dc1fe0: Add a public generated-app scaffold for minimal plain universal Expo applications.

## 7.10.4

### Patch Changes

- da9e940: Fix lint-clean Expo Runtime shell generation and declare the Expo Updates dependency required by
  generated Expo configuration for Acquisition consumers.

## 7.10.3

### Patch Changes

- 33517cb: Emit generated application sources with browser-safe public environment access.

## 7.10.2

### Patch Changes

- fdb31aa: Complete authenticated local REST operation execution for declared internal APIs.

## 7.10.1

### Patch Changes

- ca1f433: Adapt generated Expo Router navigation at the Runtime capability boundary so typed dynamic routes compile before and after route type generation.

## 7.10.0

### Minor Changes

- 37cb92a: Generate the Neon Auth client (`createNeonAuthAdapter` from `@ankhorage/auth-neon`, configured by `EXPO_PUBLIC_NEON_AUTH_URL`) and its trusted API transport for manifests that select Neon Auth. The transport sends the signed Neon session as a bearer token to the same-origin `/api/runtime/external/...` broker unless `EXPO_PUBLIC_ANKH_RUNTIME_HOST_URL` is set. Supabase generation is unchanged.

  The Auth provider is selected from the environment passed as `options.environment` to `resolveExpoRuntimeGeneratedAppScaffold`, never by global provider precedence; without an environment no Auth client is generated. Declarative `auth.signIn` and `auth.signOut` capabilities execute through the generated Auth port without exposing session tokens.

## 7.9.0

### Minor Changes

- f709fdf: Complete generated application composition: apply the manifest's active theme and mode through `ZoraProvider`, provide one application-lifetime Runtime state adapter through `ManifestProvider`, execute `navigator.navigate` on the host's existing Expo Router instance, and expose the observed route to Runtime bindings as `navigator.route`. The capability bridge publishes `createExpoRuntimeNavigationExecutor`, `resolveExpoRuntimeRouteContext` and `parseExpoRuntimeRouteParams`; API and state capability execution remain delegated unchanged.

## 7.8.3

### Patch Changes

- 2e0cccd: Resolve generated application event capabilities from canonical ZORA component metadata through the existing Runtime event resolver.

## 7.8.2

### Patch Changes

- 5c0c3a1: Generate application shells that consume responsive behavior through ZORA without directly declaring Surface.

## 7.8.1

### Patch Changes

- ad1f204: Support Contracts 27 in runtime and generated applications.

## 7.8.0

### Minor Changes

- cac9ed0: Add a configured loopback transport for declared internal API operations in generated Expo applications.

## 7.7.4

### Patch Changes

- 6b69311: Compose standalone Runtime API capability shells and align generated Permissions metadata with the published Expo exports.

## 7.7.3

### Patch Changes

- cea6efd: Emit formatter-safe generated screen sources and declare their required standalone dependencies.

## 7.7.2

### Patch Changes

- 84b4498: Allow ZORA 28.x consumers to install the Expo Runtime peer package.

## 7.7.1

### Patch Changes

- d6c1019: Emit the Expo Router TypeScript configuration required by generated application sources.

## 7.7.0

### Minor Changes

- 4ad3b2a: Add native Expo and standard browser clipboard writer providers for the published Runtime clipboard boundary.

## 7.6.0

### Minor Changes

- de4b8b8: Wrap generated Runtime screens in the canonical Responsive and ZORA providers and emit the Surface dependency required by that shell.

## 7.5.0

### Minor Changes

- b76d42e: Expose the Runtime and ZORA dependency requirements of generated manifest screen sources.

## 7.4.4

### Patch Changes

- e7aa259: Update the canonical Expo Doctor policy so Bun-generated Expo apps handle absent legacy dependency checks correctly.
- 3808a94: Bundle the public planning entrypoint so native Node ESM consumers can load generated-app planning without extensionless internal imports.

## 7.4.3

### Patch Changes

- b92473a: Publish NodeNext-compatible declarations for the generated app APIs.

## 7.4.2

### Patch Changes

- c62677b: Make the published generated-app subpath Node ESM importable.

## 7.4.1

### Patch Changes

- f4f0936: Make generated Expo app scaffolds independently installable and derive their application identity from the manifest.

## 7.4.0

### Minor Changes

- 9293c42: Expose a deterministic, filesystem-independent generated Expo app scaffold plan.

## 7.3.0

### Minor Changes

- 3caab93: Expose deterministic generated Runtime manifest-screen sources and Navigator bindings for standalone Expo app materializers.

## 7.2.0

### Minor Changes

- 3a2aec5: Expose deterministic Expo Router files for published Authoring screen routes with explicit host composition ports.

## 7.1.0

### Minor Changes

- 2ff98f0: Expose Authoring route planning without claiming Expo Router host composition is runnable.

## 7.0.5

### Patch Changes

- df7afba: Add canonical repository metadata for organization-wide inventory.

## 7.0.4

### Patch Changes

- b2ecf88: Align the Expo SDK 57 platform contract and bundled native package ranges with the current compatible patches.

## 7.0.3

### Patch Changes

- f283312: Refresh the canonical Expo SDK 57 compatibility policy for generated consumers.

## 7.0.2

### Patch Changes

- 6926133: Generate bundled media registries in the published formatting style and align the Expo 57 platform contract with Expo 57.0.31.

## 7.0.1

### Patch Changes

- 3e25084: Keep icon-font provider children mounted while web fonts load so static Expo web exports hydrate safely.

## 7.0.0

### Major Changes

- a930f62: Align the barcode scanner adapter with ZORA 25 and forward scan callbacks directly to Expo Camera.

## 6.0.3

### Patch Changes

- 7b0e21d: Return structured execution results and actionable rejection diagnostics from the Expo Runtime capability bridge.

## 6.0.2

### Patch Changes

- 533cb81: Refresh the canonical Expo SDK 57 platform baseline to Expo 57.0.30.

## 6.0.1

### Patch Changes

- d70ff0c: Consume the standalone Capability validation toolkit and canonical declaration contract.

## 6.0.0

### Major Changes

- 6248a7e: Remove the old ReaderSurface adapter and embedded EPUB/PDF engine. Use standalone @ankhorage/reader and the canonical ZORA Reader; Expo Runtime retains only capability dependency planning.

## 5.0.0

### Major Changes

- c33533a: Replace the legacy action bridge with canonical capability execution, publish the `expo.alert`
  capability catalog, and require the Contracts 24 capability baseline.

## 4.0.50

### Patch Changes

- 4374079: Update dependencies: `pdfjs-dist`.

## 4.0.49

### Patch Changes

- aa32158: Update dependencies: `@zip.js/zip.js`.

## 4.0.48

### Patch Changes

- 6a06d6b: Update Renovate-managed workflows.

## 4.0.47

### Patch Changes

- 68affbb: Update dependencies: `@zip.js/zip.js`.

## 4.0.46

### Patch Changes

- 6626e2b: Update Renovate-managed workflows.

## 4.0.45

### Patch Changes

- b272bb1: Refresh the canonical Expo SDK 57 platform projection to the current compatible Expo, Router,
  Constants, Camera, and Document Picker patch releases.

## 4.0.44

### Patch Changes

- 1179a54: Update dependencies: `@ankhorage/contracts`, `@ankhorage/devtools`, `@ankhorage/paradox`, `@ankhorage/permissions`, `@ankhorage/zora`, `@react-native-picker/picker`.

## 4.0.43

### Patch Changes

- 22134ba: Update dependencies: `@ankhorage/devtools`.

## 4.0.42

### Patch Changes

- df6952d: Update Renovate-managed workflows.

## 4.0.41

### Patch Changes

- e3d9a7a: Update Renovate-managed workflows.

## 4.0.40

### Patch Changes

- ef01f81: Update Renovate-managed workflows.
- 804e739: Update dependencies: `@ankhorage/devtools`.

## 4.0.39

### Patch Changes

- 9554295: Update dependencies: `@ankhorage/devtools`.

## 4.0.38

### Patch Changes

- ea85e27: Update dependencies: `@ankhorage/devtools`.
- 1b98941: Update Renovate-managed workflows.

## 4.0.37

### Patch Changes

- b75b362: Update Renovate-managed workflows.

## 4.0.36

### Patch Changes

- d21a4b5: Update dependencies: `@ankhorage/devtools`.

## 4.0.35

### Patch Changes

- 9f3c966: Update Renovate-managed workflows.

## 4.0.34

### Patch Changes

- 264bfa4: Update dependencies: `@ankhorage/devtools`.

## 4.0.33

### Patch Changes

- 4b00786: Update dependencies: `@ankhorage/devtools`.

## 4.0.32

### Patch Changes

- fe30002: Update Renovate-managed workflows.

## 4.0.31

### Patch Changes

- 692e960: Update Renovate-managed workflows.

## 4.0.30

### Patch Changes

- 99dccfc: Update dependencies: `@react-native-vector-icons/fontawesome5`, `@react-native-vector-icons/fontawesome6`, `@react-native-vector-icons/ionicons`, `@react-native-vector-icons/material-design-icons`, `@readium/navigator`, `@readium/shared`, `@zip.js/zip.js`, `expo-camera`, `expo-constants`, `expo-document-picker`, `expo`, `playwright-core`.

## 4.0.29

### Patch Changes

- e67ac92: Update Renovate-managed workflows.

## 4.0.28

### Patch Changes

- a4787cb: Update Renovate-managed workflows.

## 4.0.27

### Patch Changes

- b61705e: Update Renovate-managed workflows.

## 4.0.26

### Patch Changes

- 543d71c: Update Renovate-managed workflows.

## 4.0.25

### Patch Changes

- c152020: Update Renovate-managed workflows.

## 4.0.24

### Patch Changes

- f7062bc: Update Renovate-managed workflows.

## 4.0.23

### Patch Changes

- 2d9456f: Update Renovate-managed workflows.

## 4.0.22

### Patch Changes

- 6b648bc: Update Renovate-managed workflows.

## 4.0.21

### Patch Changes

- dcc39a5: Update Renovate-managed workflows.

## 4.0.20

### Patch Changes

- 6dd148f: Update Renovate-managed workflows.

## 4.0.19

### Patch Changes

- 9b5bc2a: Update Renovate-managed workflows.

## 4.0.18

### Patch Changes

- d7129cb: Update Renovate-managed workflows.

## 4.0.17

### Patch Changes

- 24f44ad: Update Renovate-managed workflows.

## 4.0.16

### Patch Changes

- ce179c1: Update Renovate-managed workflows.

## 4.0.15

### Patch Changes

- c7e90d5: Update Renovate-managed workflows.

## 4.0.14

### Patch Changes

- ddd3419: Update Renovate-managed workflows.

## 4.0.13

### Patch Changes

- cdb1de5: Update Renovate-managed workflows.

## 4.0.12

### Patch Changes

- f7cb8fa: Update Renovate-managed workflows.

## 4.0.11

### Patch Changes

- f951490: Update Renovate-managed workflows.

## 4.0.10

### Patch Changes

- 6380bd9: Update Renovate-managed workflows.

## 4.0.9

### Patch Changes

- cf5f08f: Update Renovate-managed workflows.

## 4.0.8

### Patch Changes

- bd73f1b: Update dependencies from Renovate pull request #210.
- 5b68a70: Update dependencies from Renovate pull request #216.
- 7e7e315: Update dependencies from Renovate pull request #217.

## 4.0.7

### Patch Changes

- 8eeac36: Align the canonical Expo SDK 57 platform contract with the current Expo, Router, Linking, Metro Runtime, and Constants patches.
- 858500a: Update Ankhorage dependencies: `@ankhorage/contracts`, `@ankhorage/paradox`.

## 4.0.6

### Patch Changes

- 39e0a83: Update Ankhorage dependencies: `@ankhorage/contracts`.

## 4.0.5

### Patch Changes

- 2b71c56: Update Ankhorage dependencies: `@ankhorage/contracts`.

## 4.0.4

### Patch Changes

- a713c7b: Update Ankhorage dependencies: `@ankhorage/contracts`.

## 4.0.3

### Patch Changes

- bad7bb2: Update Ankhorage dependencies: `@ankhorage/contracts`.

## 4.0.2

### Patch Changes

- 2c262b3: Update Ankhorage dependencies: `@ankhorage/contracts`.

## 4.0.1

### Patch Changes

- 00eed5c: Update Ankhorage dependencies: `@ankhorage/contracts`.

## 4.0.0

### Major Changes

- 821eff4: Consume Contracts 22.0.2 canonical screen requirement sets while preserving deterministic Expo runtime plan output.

## 3.2.17

### Patch Changes

- 813b2d8: Update Ankhorage dependencies: `@ankhorage/paradox`, `@ankhorage/zora`.

## 3.2.16

### Patch Changes

- 8dba116: Keep Expo Runtime planning headless by consuming the Permissions registry subpath and import the React permission provider only from the explicit React entrypoint.

## 3.2.15

### Patch Changes

- 161bd5b: Advance the canonical Expo SDK 57 runtime baseline to Expo 57.0.23 and keep the package peer/development contract aligned with the platform owner.

## 3.2.14

### Patch Changes

- 7f2b95b: Refresh the canonical Expo SDK 57 package projection to the current released Expo 57 patch graph,
  including the compatible React type range.

## 3.2.13

### Patch Changes

- f3d9afd: Update Ankhorage dependencies: `@ankhorage/contracts`.
- dd4521a: Update Ankhorage dependencies: `@ankhorage/zora`.

## 3.2.12

### Patch Changes

- c7773b8: Update Ankhorage dependencies: `@ankhorage/zora`.

## 3.2.11

### Patch Changes

- d70632a: Update `@ankhorage/contracts` and align the supported Expo SDK 57 patch release.

## 3.2.10

### Patch Changes

- 49b5d7d: Update Ankhorage dependencies: `@ankhorage/zora`.

## 3.2.9

### Patch Changes

- 15188b3: Update Ankhorage dependencies: `@ankhorage/contracts`.

## 3.2.8

### Patch Changes

- e43ba01: Update Ankhorage dependencies: `@ankhorage/zora`.

## 3.2.7

### Patch Changes

- 01ae7d9: Update Ankhorage dependencies: `@ankhorage/contracts`, `@ankhorage/zora`.

## 3.2.6

### Patch Changes

- 5f992a6: Update Ankhorage dependencies: `@ankhorage/permissions`.

## 3.2.5

### Patch Changes

- bcf2c01: Update the canonical Expo SDK 57 patch policy used by generated applications and platform checks.

## 3.2.4

### Patch Changes

- 281a3fa: Generate Expo layout provider imports through the focused `@ankhorage/expo-runtime/providers` subpath so unrelated capability peers do not leak into generated applications.

## 3.2.3

### Patch Changes

- 4c8afa1: Update Ankhorage dependencies: `@ankhorage/zora`.

## 3.2.2

### Patch Changes

- 1aeaf53: Expose capability-scoped barcode scanner and ebook reader adapter entrypoints, and generate bridges that avoid importing unrelated optional platform dependencies.

## 3.2.1

### Patch Changes

- 14cff2c: Update Ankhorage dependencies: `@ankhorage/zora`.

## 3.2.0

### Minor Changes

- 2c1d08a: Add the Expo ReaderSurface adapter for EPUB 3 and PDF documents, including isolated DOM rendering, swipe and keyboard pagination, protected-content handling, and declarative ebookReader dependency planning.

## 3.1.2

### Patch Changes

- 143a62a: Add executable EPUB archive expansion and overlap preflight limits for the reader adapter.

## 3.1.1

### Patch Changes

- 979cb5b: Pin the audited EPUB/PDF renderer foundations and document the isolated DOM, content-safety, and deterministic fixture contract for the reader adapter.
- 162fb2a: Update Ankhorage dependencies: `@ankhorage/contracts`.

## 3.1.0

### Minor Changes

- 955498a: Expose the five canonical static icon provider packages through the Expo platform contract, including Material Design Icons.

## 3.0.13

### Patch Changes

- dbf640c: Update Ankhorage dependencies: `@ankhorage/zora`.

## 3.0.12

### Patch Changes

- cb0e55a: Refresh the canonical Expo SDK 57 platform projection to Expo 57.0.18 and verify its complete bundled-module map in the clean compatibility fixture.

## 3.0.11

### Patch Changes

- defaa7f: Update Ankhorage dependencies: `@ankhorage/paradox`, `@ankhorage/zora`.

## 3.0.10

### Patch Changes

- b94b350: Use the Web icon-font provider during Expo static server rendering so browser hydration starts from matching font registrations.

## 3.0.9

### Patch Changes

- 15df28a: Prefer the browser icon-font provider when Expo Web matches both browser and React Native package conditions.

## 3.0.8

### Patch Changes

- cb70c0f: Expose the ZORA icon font boundary through a focused subpath so camera-free Expo apps do not load unrelated root runtime types.

## 3.0.7

### Patch Changes

- b115422: Add the shared Expo provider that loads every ZORA icon font face on Web before presenting an interactive app.

## 3.0.6

### Patch Changes

- c06e8f6: Pin the canonical generated-app Expo toolchain to Expo 57.0.17 and align React Native 0.86.3 with the current SDK 57 compatibility metadata.

## 3.0.5

### Patch Changes

- b69bb95: Include `expo-asset` as a direct generated-app dependency whenever Expo audio is planned.

## 3.0.4

### Patch Changes

- 744e3e9: Expose the Expo 57 crypto package in the canonical platform dependency projection.

## 3.0.3

### Patch Changes

- 62d80af: Require the released permissions adapter with blocked, limited, iOS notification, and settings
  recovery normalization in generated Expo runtime plans.

## 3.0.2

### Patch Changes

- a6576bc: Emit the generated barcode-scanner adapter with the canonical source format.

## 3.0.1

### Patch Changes

- c14bbd0: Expose the Expo action bridge through a lightweight public subpath that does not require native runtime peers.

## 3.0.0

### Major Changes

- 8621e2b: Align the root Expo 57 runtime with released ZORA 3 and Surface 3, and make package-wide application peers optional at install time so the public `platform` subpath remains independently consumable by headless planners. Root and feature entrypoints still require consumers to install the peers they execute.

## 2.7.0

### Minor Changes

- b3f74f3: Add the canonical Expo 57 platform contract, migrate runtime planning and adapters to the SDK 57 baseline, and validate the declared package set with Expo CLI and Expo Doctor.

## 2.6.0

### Minor Changes

- 55615bc: Narrow Expo runtime planning to the screen capability and permission requirements it actually consumes, so unrelated manifest contract changes do not couple into Expo planning.

## 2.5.1

### Patch Changes

- f616cdf: Fix brokered OAuth host detection so custom native, development-client, and standalone builds are not misclassified as Expo Go.

## 2.5.0

### Minor Changes

- b6541d8: Add runtime readiness detection that rejects Expo Go for brokered native OAuth and requires a custom development or standalone build with the configured app scheme.

## 2.4.0

### Minor Changes

- b2e39b8: Classify Expo authentication browser results into neutral OAuth transport responses.

## 2.3.0

### Minor Changes

- de6bd74: Add canonical native scheme planning for enabled Expo application targets.

## 2.2.1

### Patch Changes

- f9a8210: Expose bundled media resolution and registry generation through a lightweight bundled-media subpath.

## 2.2.0

### Minor Changes

- 3ac63a6: Add Expo/Metro bundled media resolution and static registry source generation for canonical app-relative media paths.

## 2.1.0

### Minor Changes

- 2d4b9c2: Add an isolated Expo media-picker subpath for transient file and photo-library selection, returning canonical media bytes and metadata without leaking local picker URIs into authoring state.

## 2.0.0

### Major Changes

- 3ef194b: Align public manifest planning APIs with Contracts 6 and its canonical Ankhorage module fields. Expo config `plugins` remain unchanged as a separate Expo ecosystem concept.

## 1.0.0

### Major Changes

- a7d0270: Consume the canonical Contracts 4 app-manifest boundary for Expo runtime planning.

## 0.0.11

### Patch Changes

- 0afa890: Update ZORA

## 0.0.10

### Patch Changes

- a5e7279: Publish Expo Runtime with `@ankhorage/contracts` 2.0.0 so downstream consumers resolve a single compatible manifest contract.

## 0.0.9

### Patch Changes

- ca0824d: Consume the permissions provider metadata release from `@ankhorage/permissions`.

## 0.0.8

### Patch Changes

- 681f7e1: Add app output model helpers for dependency maps, native plugin output, Android permissions, and combined Expo plan output.

## 0.0.7

### Patch Changes

- 7eddf62: Add generated layout helper output for Expo provider imports.

## 0.0.6

### Patch Changes

- 5f947ed: Add Expo-aware runtime action bridge helpers for navigation, theme toggling, logging, alerts, and delegated action handlers.

## 0.0.5

### Patch Changes

- 0573919: Add a generated barcode scanner adapter source helper for standalone Expo app generation.

## 0.0.4

### Patch Changes

- 264d7da: Update CONTRACTS

## 0.0.3

### Patch Changes

- 1919ae8: Add a public planning entrypoint for Expo runtime resolution.

## 0.0.2

### Patch Changes

- ba20014: Release trigger

## 0.0.1

### Patch Changes

- 1f9a5dc: Add the Expo runtime plan resolver, provider wrapper, scanner adapter, and
  component registry factory so generated apps and Studio preview can share the
  same Expo runtime implementation path.
