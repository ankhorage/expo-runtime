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

test('uses explicit native protected-session controls and restores after a true background transition', () => {
  const source = createGeneratedRuntimeShellSource(
    {
      ...MANIFEST,
      deviceAuthentication: { protectedSession: true },
      infra: { environments: { local: { auth: { provider: 'supabase' } } }, modules: {} },
      localStores: { consumers: { protected: { authSession: { store: 'auth-session' } } } },
    },
    ['deviceAuthentication'],
    [],
    'local',
  );

  expect(source).toContain(
    "import { Fragment, useEffect, useMemo, useRef, useState } from 'react';",
  );
  expect(source).toContain('AppState, Platform, Pressable, Text, View');
  expect(source).toContain('const protectedSessionControls = useProtectedSessionLifecycle();');
  expect(source).toContain('{protectedSessionControls}');
  expect(source).toContain("if (state === 'background') {");
  expect(source).toContain(
    'void enqueueLifecycleAsync(suspendProtectedSessionAsync).then(notifyRuntimeAuthSessionChanged);',
  );
  expect(source).toContain("if (state === 'active' && wasBackgroundedRef.current)");
  expect(source).toContain("if (Platform.OS === 'web') return null;");
  expect(source).toContain('optInProtectedSessionAsync()');
  expect(source).toContain('optOutProtectedSessionAsync()');
});
