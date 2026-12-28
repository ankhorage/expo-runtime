import { expect, test } from 'bun:test';

import { createGeneratedRuntimeMapMarkerImagesSource } from './generatedRuntimeMapMarkerImagesSource';

test('emits platform-specific native marker artwork loading through the existing bundled-media registry', () => {
  const sources = createGeneratedRuntimeMapMarkerImagesSource();
  const neutral = sources.find(
    ({ relativePath }) => relativePath === 'src/generated/runtimeMapMarkerImages.ts',
  )?.source;
  const native = sources.find(
    ({ relativePath }) => relativePath === 'src/generated/runtimeMapMarkerImages.native.ts',
  )?.source;
  const web = sources.find(
    ({ relativePath }) => relativePath === 'src/generated/runtimeMapMarkerImages.web.ts',
  )?.source;

  expect(native).toContain("from '@ankhorage/expo-runtime/bundled-media'");
  expect(native).toContain("from '@ankhorage/expo-runtime/native-map-markers'");
  expect(native).toContain("from './runtimeBundledMedia'");
  expect(native).toContain('type ExpoBundledMediaValue');
  expect(native).toContain("import type { ImageURISource } from 'react-native';");
  expect(native).toContain('marker.appearance.imageUri, marker.appearance.selectedImageUri');
  expect(native).toContain('isUnknownArray(slot) ? slot : []');
  expect(native).toContain("if (asset?.kind !== 'image') return [];");
  expect(native).toContain('loadExpoRuntimeNativeMapMarkerImageAsync(source)');
  expect(native).toContain('getNativeMarkerImageKey(source)');
  expect(native).not.toContain('as any');
  expect(neutral).toBe(
    '/** Preserve the web Map provider path without loading native image references. */\n' +
      'export function useGeneratedRuntimeMapMarkerImages(): undefined {\n' +
      '  return undefined;\n' +
      '}\n',
  );
  expect(web).toBe(neutral);
});
