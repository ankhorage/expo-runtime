import { describe, expect, test } from 'bun:test';

import { isForwardPlatformPatchRange } from '../scripts/isForwardPlatformPatchRange';
import { isSupportedPeerRange } from '../scripts/isSupportedPeerRange';

import { EXPO_PLATFORM } from './platform';

interface PackageManifest {
  readonly devDependencies: Readonly<Record<string, string>>;
}

describe('EXPO_PLATFORM', () => {
  test('represents the supported Expo 58 native platform without a tvOS claim', () => {
    expect(EXPO_PLATFORM.sdk).toBe(58);
    expect(EXPO_PLATFORM.architecture).toBe('new-architecture-only');
    expect(EXPO_PLATFORM.platforms).toEqual({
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
    });
    expect('tvos' in EXPO_PLATFORM.platforms).toBe(false);
  });

  test('keeps runtime and tooling package identities in one contract', () => {
    expect(EXPO_PLATFORM.runtime.expo.name).toBe('expo');
    expect(Number(EXPO_PLATFORM.runtime.expo.version.split('.')[0])).toBe(EXPO_PLATFORM.sdk);
    expect(EXPO_PLATFORM.runtime.reactNative.name).toBe('react-native');
    expect(EXPO_PLATFORM.packages.crypto.name).toBe('expo-crypto');
    expect(EXPO_PLATFORM.tooling.node.lts).toBe(24);
    expect(EXPO_PLATFORM.tooling.node.version).toBe(`${EXPO_PLATFORM.tooling.node.lts}.x`);
    expect(EXPO_PLATFORM.tooling.expoDoctor.name).toBe('expo-doctor');
    expect(EXPO_PLATFORM.tooling.expoDoctor.version).toMatch(/^1\.\d+\.\d+$/u);
    expect(EXPO_PLATFORM.tooling.reactTypes.name).toBe('@types/react');
    expect(EXPO_PLATFORM.animation.worklets.name).toBe('react-native-worklets');
    expect(EXPO_PLATFORM.navigation.expoRouter.version).toMatch(/^~58\./u);
    expect(EXPO_PLATFORM.packages.metroRuntime.version).toMatch(/^~58\./u);
    expect(EXPO_PLATFORM.packages.constants.version).toMatch(/^~58\./u);
    expect(EXPO_PLATFORM.packages.imagePicker.version).toMatch(/^~58\./u);
    expect(EXPO_PLATFORM.packages.localAuthentication.version).toMatch(/^~58\./u);
  });

  test('keeps the development static web graph on the generated SDK 58 router matrix', async () => {
    const manifest = (await Bun.file(
      new URL('../package.json', import.meta.url),
    ).json()) as PackageManifest;

    expect(manifest.devDependencies['@expo/metro-runtime']).toBe(
      EXPO_PLATFORM.packages.metroRuntime.version,
    );
    expect(manifest.devDependencies['expo-router']).toBe(
      EXPO_PLATFORM.navigation.expoRouter.version,
    );
  });
});

describe('EXPO_PLATFORM icon providers', () => {
  test('owns the complete static provider package inventory', () => {
    expect(
      Object.fromEntries(
        Object.entries(EXPO_PLATFORM.ui.iconProviders).map(([provider, dependency]) => [
          provider,
          dependency.name,
        ]),
      ),
    ).toEqual({
      Ionicons: '@react-native-vector-icons/ionicons',
      FontAwesome: '@react-native-vector-icons/fontawesome',
      FontAwesome5: '@react-native-vector-icons/fontawesome5',
      FontAwesome6: '@react-native-vector-icons/fontawesome6',
      MaterialDesignIcons: '@react-native-vector-icons/material-design-icons',
    });
  });
});

describe('platform patch ranges', () => {
  test('accepts only forward patches of declared tilde or caret ranges', () => {
    expect(isForwardPlatformPatchRange('~1.2.4', '~1.2.3')).toBe(true);
    expect(isForwardPlatformPatchRange('^1.2.4', '^1.2.3')).toBe(true);
    expect(isForwardPlatformPatchRange('~1.2.3', '~1.2.4')).toBe(false);
    expect(isForwardPlatformPatchRange('~1.3.0', '~1.2.3')).toBe(false);
    expect(isForwardPlatformPatchRange('~2.0.0', '~1.2.3')).toBe(false);
    expect(isForwardPlatformPatchRange('^1.2.4', '~1.2.3')).toBe(false);
    expect(isForwardPlatformPatchRange('1.2.4', '1.2.3')).toBe(false);
    expect(isForwardPlatformPatchRange('~1.2.4-beta.1', '~1.2.3')).toBe(false);
  });

  test('permits exact forward development patches only when explicitly requested', () => {
    expect(isForwardPlatformPatchRange('1.2.4', '1.2.3', true)).toBe(true);
    expect(isForwardPlatformPatchRange('1.2.3', '1.2.4', true)).toBe(false);
    expect(isForwardPlatformPatchRange('1.3.0', '1.2.3', true)).toBe(false);
    expect(isForwardPlatformPatchRange('2.0.0', '1.2.3', true)).toBe(false);
    expect(isForwardPlatformPatchRange('~1.2.4', '1.2.3', true)).toBe(false);
    expect(isForwardPlatformPatchRange('1.2.4-beta.1', '1.2.3', true)).toBe(false);
  });

  test('keeps the native renderer baseline exact and permits SVG fixes within its minor', () => {
    expect(EXPO_PLATFORM.runtime.react.version).toMatch(/^\d+\.\d+\.\d+$/u);
    expect(EXPO_PLATFORM.runtime.reactDom.version).toBe(EXPO_PLATFORM.runtime.react.version);
    expect(EXPO_PLATFORM.runtime.reactNative.version).toMatch(/^\d+\.\d+\.\d+$/u);
    expect(EXPO_PLATFORM.ui.svg.version).toMatch(/^~\d+\.\d+\.\d+$/u);
    const { svg } = EXPO_PLATFORM.ui;
    expect(svg.expoInstallExclude).toMatch(/^react-native-svg@\d+\.\d+\.\d+$/u);
    expect(
      isForwardPlatformPatchRange(svg.version, `~${svg.expoInstallExclude.split('@')[1]}`),
    ).toBe(true);
  });
});

describe('platform peer ranges', () => {
  test('admits the platform version through its own or an earlier patch of the same minor', () => {
    expect(isSupportedPeerRange('58.1.4', '58.1.4')).toBe(true);
    expect(isSupportedPeerRange('~58.1.2', '58.1.4')).toBe(true);
    expect(isSupportedPeerRange('~58.0.14', '~58.0.15')).toBe(true);
    expect(isSupportedPeerRange('^13.1.4', '^13.1.4')).toBe(true);
  });

  test('rejects peers that exclude the platform version or leave its minor', () => {
    expect(isSupportedPeerRange('~58.1.5', '58.1.4')).toBe(false);
    expect(isSupportedPeerRange('~58.0.2', '58.1.4')).toBe(false);
    expect(isSupportedPeerRange('~59.1.2', '58.1.4')).toBe(false);
    expect(isSupportedPeerRange('58.1.2', '58.1.4')).toBe(false);
    expect(isSupportedPeerRange('^58.1.2', '58.1.4')).toBe(false);
    expect(isSupportedPeerRange('~58.1.2-beta.1', '58.1.4')).toBe(false);
  });
});
