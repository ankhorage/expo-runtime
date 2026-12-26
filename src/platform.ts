export interface ExpoPlatformPackage {
  readonly name: string;
  readonly version: string;
}

function definePackage(name: string, version: string): ExpoPlatformPackage {
  return { name, version };
}

/**
 * The canonical Ankhorage projection of the supported Expo platform.
 *
 * Package versions come from Expo SDK 58's bundled native module map. Keep this
 * structure as the only hand-maintained Expo compatibility authority in this
 * repository; generated manifests and runtime planning derive from it.
 */
export const EXPO_PLATFORM = {
  sdk: 58,
  architecture: 'new-architecture-only',
  runtime: {
    expo: definePackage('expo', '58.1.5'),
    react: definePackage('react', '19.3.0'),
    reactDom: definePackage('react-dom', '19.3.0'),
    reactNative: definePackage('react-native', '0.88.2'),
    reactNativeWeb: definePackage('react-native-web', '~0.21.4'),
  },
  tooling: {
    node: {
      lts: 24,
      version: '24.x',
    },
    nodeTypes: definePackage('@types/node', '^24.13.3'),
    reactTypes: definePackage('@types/react', '~19.3.3'),
    typescript: definePackage('typescript', '~6.0.3'),
    expoDoctor: definePackage('expo-doctor', '1.21.9'),
  },
  navigation: {
    expoRouter: definePackage('expo-router', '~58.1.2'),
    screens: definePackage('react-native-screens', '~4.31.0'),
    safeArea: definePackage('react-native-safe-area-context', '~5.11.1'),
  },
  animation: {
    reanimated: definePackage('react-native-reanimated', '4.7.1'),
    worklets: definePackage('react-native-worklets', '0.13.3'),
    gestureHandler: definePackage('react-native-gesture-handler', '~3.3.0'),
  },
  ui: {
    svg: {
      ...definePackage('react-native-svg', '~15.16.2'),
      // Expo 58 still recommends the patch with the upstream web export defects.
      expoInstallExclude: 'react-native-svg@15.16.0',
    },
    iconProviders: {
      Ionicons: definePackage('@react-native-vector-icons/ionicons', '^13.1.4'),
      FontAwesome: definePackage('@react-native-vector-icons/fontawesome', '^13.1.4'),
      FontAwesome5: definePackage('@react-native-vector-icons/fontawesome5', '^13.1.4'),
      FontAwesome6: definePackage('@react-native-vector-icons/fontawesome6', '^13.1.4'),
      MaterialDesignIcons: definePackage(
        '@react-native-vector-icons/material-design-icons',
        '^13.1.4',
      ),
    },
  },
  packages: {
    metroRuntime: definePackage('@expo/metro-runtime', '~58.0.19'),
    asset: definePackage('expo-asset', '~58.0.21'),
    audio: definePackage('expo-audio', '~58.0.12'),
    authSession: definePackage('expo-auth-session', '~58.0.21'),
    camera: definePackage('expo-camera', '~58.0.15'),
    clipboard: definePackage('expo-clipboard', '~58.0.4'),
    constants: definePackage('expo-constants', '~58.0.16'),
    crypto: definePackage('expo-crypto', '~58.0.9'),
    devClient: definePackage('expo-dev-client', '~58.0.23'),
    documentPicker: definePackage('expo-document-picker', '~58.0.5'),
    fileSystem: definePackage('expo-file-system', '~58.0.18'),
    font: definePackage('expo-font', '~58.0.12'),
    image: definePackage('expo-image', '~58.0.19'),
    imagePicker: definePackage('expo-image-picker', '~58.0.10'),
    localAuthentication: definePackage('expo-local-authentication', '~58.0.3'),
    linearGradient: definePackage('expo-linear-gradient', '~58.0.4'),
    linking: definePackage('expo-linking', '~58.0.18'),
    localization: definePackage('expo-localization', '~58.0.5'),
    location: definePackage('expo-location', '~58.0.24'),
    mediaLibrary: definePackage('expo-media-library', '~58.0.15'),
    notifications: definePackage('expo-notifications', '~58.1.12'),
    secureStore: definePackage('expo-secure-store', '~58.0.4'),
    splashScreen: definePackage('expo-splash-screen', '~58.0.16'),
    statusBar: definePackage('expo-status-bar', '~58.0.6'),
    updates: definePackage('expo-updates', '~58.0.25'),
    webBrowser: definePackage('expo-web-browser', '~58.1.0'),
  },
  platforms: {
    android: {
      compileSdk: 37,
      edgeToEdge: true,
      minimumApiLevel: 24,
      minimumVersion: 7,
      targetSdk: 36,
    },
    ios: {
      minimumVersion: '16.4',
      minimumXcodeVersion: '26.4',
    },
  },
} as const;

export type ExpoPlatform = typeof EXPO_PLATFORM;
