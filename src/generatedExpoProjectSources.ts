import { EXPO_PLATFORM } from './platform';

export interface ExpoRuntimeExpoProjectIdentity {
  readonly name: string;
  readonly slug: string;
  readonly version: string;
}

/*** Render the shared, independently installable Expo project sources for a supplied project identity. */
export function resolveExpoRuntimeExpoProjectSources(
  identity: ExpoRuntimeExpoProjectIdentity,
  dependencies: Readonly<Record<string, string>>,
) {
  return {
    expoEnvironmentDeclarationSource: '/// <reference types="expo/types" />\n',
    packageSource: `${JSON.stringify(
      {
        name: identity.slug,
        version: identity.version,
        private: true,
        type: 'module',
        main: 'expo-router/entry',
        dependencies: {
          ...dependencies,
          '@expo/metro-runtime': EXPO_PLATFORM.packages.metroRuntime.version,
          expo: EXPO_PLATFORM.runtime.expo.version,
          'expo-constants': EXPO_PLATFORM.packages.constants.version,
          'expo-linking': EXPO_PLATFORM.packages.linking.version,
          'expo-router': EXPO_PLATFORM.navigation.expoRouter.version,
          react: EXPO_PLATFORM.runtime.react.version,
          'react-dom': EXPO_PLATFORM.runtime.reactDom.version,
          'react-native': EXPO_PLATFORM.runtime.reactNative.version,
          'react-native-safe-area-context': EXPO_PLATFORM.navigation.safeArea.version,
          'react-native-screens': EXPO_PLATFORM.navigation.screens.version,
          'react-native-web': EXPO_PLATFORM.runtime.reactNativeWeb.version,
        },
      },
      null,
      2,
    )}\n`,
    typeScriptConfigSource: `{
  "extends": "expo/tsconfig.base",
  "compilerOptions": {
    "strict": true,
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["**/*.ts", "**/*.tsx", ".expo/types/**/*.ts", "expo-env.d.ts"]
}
`,
  };
}
