# Expo platform contract

`@ankhorage/expo-runtime/platform` is the single Ankhorage authority for the supported Expo platform baseline. Consumers should read `EXPO_PLATFORM` rather than copying Expo, React Native, navigation, animation, module, tooling, or native-platform versions into another table.

The contract targets Expo SDK 58 and React Native 0.88. Expo, React, React DOM and React Native remain exact because the native renderer and SDK compatibility baseline are coupled. Peer ranges alone do not establish native renderer compatibility. The repository's development React and React DOM pins may advance together within the same minor version; the generated application and published native peer baseline remain the exact SDK versions. Declared tilde or caret ranges may advance by patch within their minor version. SVG uses the fixed 15.16.2 patch baseline to include the upstream web fixes ([react-native-svg 15.16.2](https://github.com/software-mansion/react-native-svg/releases/tag/v15.16.2)). The existing platform and packed-runtime compatibility fixtures use Expo's version-qualified `expo.install.exclude` only for the stale `react-native-svg@15.16.0` recommendation. They independently verify the installed SVG version against the canonical forward patch range before running Expo's CLI and Doctor checks. A changed upstream recommendation is not excluded. The contract records the Node 24 LTS and TypeScript 6 toolchain policy, New-Architecture-only support, Android 7/API 24 with compile SDK 37, target SDK 36 and edge-to-edge layout, and iOS 16.4 with Xcode 26.4. tvOS is intentionally not advertised.

`EXPO_PLATFORM.ui.iconProviders` is the canonical provider-to-package inventory for the five static React Native Vector Icons families used by Surface and ZORA. Generated applications use each package name both as a direct dependency and as its Expo config plugin so native builds register the static fonts.

The repository compatibility check assembles a clean temporary app directly from `EXPO_PLATFORM`, installs its app-owned dependencies, verifies every projected compatibility range against that exact Expo package's `bundledNativeModules.json`, and runs the app's local `expo install --check` and `expo-doctor` binaries. The same check verifies that this package's peer and development dependencies are projections of the contract.

The separate `bun run validate:web-barcode` browser fixture proves Expo Camera Web recognition through the real adapter callback for QR, valid EAN-13, and valid EAN-8 inputs. Unit event-normalization coverage is intentionally not treated as decoder acceptance.

## Package-wide peers and the headless platform subpath

npm peer metadata applies to a whole package even though Expo Runtime has multiple public entrypoints. The entrypoints have different runtime needs:

| Dependency                                        | Classification         | Requiring entrypoint or capability                   | Required by `./platform`                                            |
| ------------------------------------------------- | ---------------------- | ---------------------------------------------------- | ------------------------------------------------------------------- |
| `@ankhorage/contracts`                            | package type contract  | public planning, action, media, and OAuth types      | no; retained as a lightweight dependency for published declarations |
| `@ankhorage/runtime`                              | feature runtime        | `./clipboard` clipboard writer                       | no                                                                  |
| `@ankhorage/permissions`                          | feature runtime        | `./providers` and `./planning` permission resolution | no                                                                  |
| `@ankhorage/zora`                                 | feature runtime        | `./barcode-scanner` adapter and component registry   | no                                                                  |
| `expo`, `expo-camera`, React, React Native        | feature runtime        | `./barcode-scanner` and its Expo Camera environment  | no                                                                  |
| `expo-clipboard`                                  | feature runtime        | `./clipboard` clipboard writer                       | no                                                                  |
| `expo-constants`                                  | feature subpath        | `./oauth-browser-runtime`                            | no                                                                  |
| Document Picker, File System, Image Picker        | optional capabilities  | `./media-picker` operations                          | no                                                                  |
| Devtools, Paradox, and the ZORA 3/Surface 3 graph | development validation | repository tooling and packed runtime acceptance     | no                                                                  |
| Scoped React Native Vector Icons packages, Expo Font | optional UI peers    | `./icon-fonts` static icon rendering                 | no                                                                  |

Generated layouts import `ExpoRuntimeProviders` from the focused `@ankhorage/expo-runtime/providers` subpath. Scanner and icon-font APIs are likewise capability-scoped, as is runtime plan resolution through `@ankhorage/expo-runtime/planning`. The peer-independent layout integration helper and its types remain available from the root, as do the type-only runtime-plan identifiers. The root entrypoint can therefore load without optional Expo UI peers.

All application/runtime peers are optional at package-install time so a Node planner can install the released package and import the root or `@ankhorage/expo-runtime/platform` without materializing the Expo UI graph. Invoking a capability subpath still requires that capability's peers; consumers must install the peers for every feature they use.

`bun run validate:headless-platform` permanently proves the packed `./platform` boundary. `bun run validate:packed-runtime` separately proves that the real root runtime compiles and bundles with released ZORA 3, Surface 3, Expo 57, React 19.2.3, React Native 0.86.3, and React Native Web 0.21.3.
