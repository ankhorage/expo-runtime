import { expect, test } from 'bun:test';

import type { AppManifest } from '@ankhorage/contracts';

import { createGeneratedRuntimeShellSource } from './generatedRuntimeShellSource';

const MANIFEST: Pick<AppManifest, 'metadata'> = {
  metadata: {
    category: 'utilities_tools',
    name: 'Generated App',
    slug: 'generated-app',
    themeId: 'default',
    version: '1.2.3',
  },
};

test('selects the native device-authentication host only when the generated plan requires it', () => {
  const withoutDeviceAuthentication = createGeneratedRuntimeShellSource(MANIFEST, [], []);
  const withDeviceAuthentication = createGeneratedRuntimeShellSource(
    { ...MANIFEST, deviceAuthentication: { appLock: { launchLock: true } } },
    ['deviceAuthentication'],
    [],
  );

  expect(withoutDeviceAuthentication).not.toContain('expo-runtime/device-authentication');
  expect(withoutDeviceAuthentication).not.toContain('renderGeneratedRuntimeLockedContent');
  expect(withDeviceAuthentication).toContain(
    "from '@ankhorage/expo-runtime/device-authentication';",
  );
  expect(withDeviceAuthentication).toContain('lockedContent={renderGeneratedRuntimeLockedContent}');
  expect(withDeviceAuthentication).toContain('<Text>This app is locked.</Text>');
  expect(withDeviceAuthentication).toContain('onPress={() => void unlockAsync()}');
  expect(withDeviceAuthentication).toContain(
    '<ExpoRuntimeProviders providers={["deviceAuthentication"]}>',
  );
});
