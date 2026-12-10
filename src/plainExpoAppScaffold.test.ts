import { expect, test } from 'bun:test';

import { resolveExpoRuntimePlainExpoAppScaffold } from './plainExpoAppScaffold';
import { EXPO_PLATFORM } from './platform';

test('emits a complete deterministic plain universal Expo application inventory', () => {
  const identity = { name: 'Plain Expo App', slug: 'plain-expo-app', version: '1.2.3' };
  const result = resolveExpoRuntimePlainExpoAppScaffold(identity);

  expect(result).toEqual(resolveExpoRuntimePlainExpoAppScaffold(identity));
  expect(result.files.map(({ relativePath }) => relativePath)).toEqual([
    'package.json',
    'app.config.ts',
    'tsconfig.json',
    'expo-env.d.ts',
    'app/index.tsx',
  ]);

  const packageSource = result.files[0]?.source ?? '';
  expect(packageSource).toContain(`"expo": "${EXPO_PLATFORM.runtime.expo.version}"`);
  expect(packageSource).toContain(
    `"expo-router": "${EXPO_PLATFORM.navigation.expoRouter.version}"`,
  );
  expect(packageSource).toContain(`"react-native": "${EXPO_PLATFORM.runtime.reactNative.version}"`);
  expect(packageSource).toContain(
    `"expo-constants": "${EXPO_PLATFORM.packages.constants.version}"`,
  );
  expect(packageSource).toContain(`"expo-linking": "${EXPO_PLATFORM.packages.linking.version}"`);
  expect(packageSource).not.toContain('@ankhorage/');
  expect(packageSource).not.toContain('@ankhorage/zora');
  expect(packageSource).not.toContain('@ankhorage/surface');

  expect(result.files[1]?.source).toContain("platforms: ['ios', 'android', 'web']");
  expect(result.files[1]?.source).toContain("web: { output: 'static' }");
  expect(result.files[1]?.source).toContain("name: 'Plain Expo App'");
  expect(result.files[4]?.source).toContain("from 'react-native'");
  expect(result.files[4]?.source).not.toContain('@ankhorage/');
  expect(result.files[4]?.source).not.toContain('manifest');
});
