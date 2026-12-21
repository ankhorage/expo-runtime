import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import metroRuntimePackage from '@expo/metro-runtime/package.json' with { type: 'json' };
import expoRouterPackage from 'expo-router/package.json' with { type: 'json' };

import { EXPO_PLATFORM, type ExpoPlatformPackage } from '../src/platform';

import { assertInstalledSvgVersionAsync } from './assertInstalledSvgVersionAsync';
import { isForwardPlatformPatchRange } from './isForwardPlatformPatchRange';
import { isSupportedPeerRange } from './isSupportedPeerRange';

const repositoryRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const fixtureRoot = await mkdtemp(join(tmpdir(), 'ankhorage-expo-platform-'));
const runtimePackages = Object.values(EXPO_PLATFORM.runtime);
const navigationPackages = Object.values(EXPO_PLATFORM.navigation);
const animationPackages = Object.values(EXPO_PLATFORM.animation);
const uiPackages = [EXPO_PLATFORM.ui.svg];
const iconProviderPackages = Object.values(EXPO_PLATFORM.ui.iconProviders);
const expoPackages = Object.values(EXPO_PLATFORM.packages);
const ownedPeerPackages = [
  EXPO_PLATFORM.runtime.expo,
  EXPO_PLATFORM.runtime.react,
  EXPO_PLATFORM.runtime.reactNative,
  EXPO_PLATFORM.packages.camera,
  EXPO_PLATFORM.packages.constants,
  EXPO_PLATFORM.packages.documentPicker,
  EXPO_PLATFORM.packages.fileSystem,
  EXPO_PLATFORM.packages.font,
  EXPO_PLATFORM.packages.imagePicker,
  EXPO_PLATFORM.packages.localAuthentication,
  ...iconProviderPackages,
];
const staticWebRuntimePackages = new Map([
  [EXPO_PLATFORM.packages.metroRuntime, `~${metroRuntimePackage.version}`],
  [EXPO_PLATFORM.navigation.expoRouter, `~${expoRouterPackage.version}`],
]);
const bundledNativeModulePackages = [
  ...runtimePackages.filter((dependency) => dependency.name !== 'expo'),
  ...navigationPackages,
  ...animationPackages,
  ...uiPackages,
  ...expoPackages,
];
const fixtureDependencies = toDependencyMap([
  ...runtimePackages,
  ...navigationPackages,
  ...animationPackages,
  ...uiPackages,
  ...iconProviderPackages,
  ...expoPackages,
]);
try {
  await validateRepositoryManifest();
  await Bun.write(
    join(fixtureRoot, 'package.json'),
    `${JSON.stringify(
      {
        name: 'ankhorage-expo-platform-compatibility-fixture',
        version: '0.0.0',
        private: true,
        main: 'expo-router/entry',
        engines: { node: EXPO_PLATFORM.tooling.node.version },
        dependencies: fixtureDependencies,
        expo: { install: { exclude: [EXPO_PLATFORM.ui.svg.expoInstallExclude] } },
        devDependencies: toDependencyMap([
          EXPO_PLATFORM.tooling.expoDoctor,
          EXPO_PLATFORM.tooling.nodeTypes,
          EXPO_PLATFORM.tooling.reactTypes,
          EXPO_PLATFORM.tooling.typescript,
        ]),
      },
      null,
      2,
    )}\n`,
  );
  await Bun.write(
    join(fixtureRoot, 'app.json'),
    `${JSON.stringify(
      {
        expo: {
          name: 'Ankhorage Expo Platform Compatibility',
          slug: 'ankhorage-expo-platform-compatibility',
          version: '1.0.0',
          platforms: ['android', 'ios', 'web'],
          plugins: [
            [
              EXPO_PLATFORM.packages.camera.name,
              {
                barcodeScannerEnabled: true,
                microphonePermission: false,
                recordAudioAndroid: false,
              },
            ],
            EXPO_PLATFORM.packages.audio.name,
            EXPO_PLATFORM.packages.mediaLibrary.name,
            EXPO_PLATFORM.packages.location.name,
            EXPO_PLATFORM.packages.notifications.name,
            ...iconProviderPackages.map((dependency) => dependency.name),
          ],
        },
      },
      null,
      2,
    )}\n`,
  );

  await run('bun', ['install'], fixtureRoot);
  await validateBundledNativeModules(fixtureRoot);
  await assertInstalledSvgVersionAsync(fixtureRoot);
  await run(join(fixtureRoot, 'node_modules/.bin/expo'), ['install', '--check'], fixtureRoot);
  await run(join(fixtureRoot, 'node_modules/.bin/expo-doctor'), [], fixtureRoot);
} finally {
  await rm(fixtureRoot, { recursive: true, force: true });
}
function toDependencyMap(packages: readonly ExpoPlatformPackage[]): Record<string, string> {
  return Object.fromEntries(packages.map((dependency) => [dependency.name, dependency.version]));
}
async function validateBundledNativeModules(fixtureRoot: string): Promise<void> {
  const bundledNativeModules = asStringRecord(
    JSON.parse(
      await Bun.file(join(fixtureRoot, 'node_modules', 'expo', 'bundledNativeModules.json')).text(),
    ),
  );
  for (const dependency of bundledNativeModulePackages) {
    const actual = bundledNativeModules[dependency.name];
    if (actual === undefined || !isCompatibleBundledNativeModuleRange(dependency.version, actual)) {
      throw new Error(
        `EXPO_PLATFORM ${dependency.name} must match or advance within the Expo bundled patch range: expected '${actual ?? 'missing'}', received '${dependency.version}'.`,
      );
    }
  }
}
/*** Accepts an explicit forward tilde patch policy within Expo's bundled minor version. */
function isCompatibleBundledNativeModuleRange(policy: string, bundled: string): boolean {
  if (policy === bundled) return true;
  if (!policy.startsWith('~')) return false;
  const bundledRange = /^\d+\.\d+\.\d+$/u.test(bundled) ? `~${bundled}` : bundled;
  return isForwardPlatformPatchRange(policy, bundledRange);
}
async function validateRepositoryManifest(): Promise<void> {
  const manifest = asRecord(
    JSON.parse(await Bun.file(join(repositoryRoot, 'package.json')).text()),
  );
  const peerDependencies = asStringRecord(manifest.peerDependencies);
  const peerDependenciesMeta = asRecord(manifest.peerDependenciesMeta);
  const devDependencies = asStringRecord(manifest.devDependencies);
  const engines = asStringRecord(manifest.engines);

  for (const dependency of ownedPeerPackages) {
    assertPeerRange(peerDependencies, dependency);
    assertVersion(
      devDependencies,
      dependency,
      'devDependencies',
      dependency.name === EXPO_PLATFORM.runtime.react.name,
    );
    assertOptionalPeer(peerDependenciesMeta, dependency.name);
  }
  for (const [dependency, installedRange] of staticWebRuntimePackages) {
    assertVersion(devDependencies, dependency, 'devDependencies');
    assertVersion({ [dependency.name]: installedRange }, dependency, 'installed dependencies');
  }
  assertMatchingVersion(peerDependencies, devDependencies, '@ankhorage/permissions');
  assertOptionalPeer(peerDependenciesMeta, '@ankhorage/permissions');
  assertMatchingVersion(peerDependencies, devDependencies, '@ankhorage/zora');
  assertOptionalPeer(peerDependenciesMeta, '@ankhorage/zora');
  assertVersion(devDependencies, EXPO_PLATFORM.runtime.reactDom, 'devDependencies', true);
  if (devDependencies.react !== devDependencies['react-dom']) {
    throw new Error('Development React and React DOM must use the same exact version.');
  }
  assertVersion(devDependencies, EXPO_PLATFORM.runtime.reactNativeWeb, 'devDependencies');
  assertVersion(devDependencies, EXPO_PLATFORM.navigation.safeArea, 'devDependencies');
  assertCaretMajorRange(devDependencies, EXPO_PLATFORM.tooling.nodeTypes, 'devDependencies');
  assertTildeMinorRange(devDependencies, EXPO_PLATFORM.tooling.reactTypes, 'devDependencies');
  assertVersion(devDependencies, EXPO_PLATFORM.tooling.typescript, 'devDependencies');

  if (engines.node !== EXPO_PLATFORM.tooling.node.version) {
    throw new Error(
      `package.json engines.node must be '${EXPO_PLATFORM.tooling.node.version}', received '${engines.node ?? 'missing'}'.`,
    );
  }
}

function assertCaretMajorRange(
  dependencies: Readonly<Record<string, string>>,
  expected: ExpoPlatformPackage,
  field: string,
): void {
  const actual = dependencies[expected.name];
  const expectedRange = /^\^(\d+)\.\d+\.\d+$/u.exec(expected.version);
  const actualRange = typeof actual === 'string' ? /^\^(\d+)\.\d+\.\d+$/u.exec(actual) : null;
  if (expectedRange === null) {
    throw new Error(`EXPO_PLATFORM ${expected.name} must use a caret major range.`);
  }
  if (actualRange === null || actualRange[1] !== expectedRange[1]) {
    throw new Error(
      `package.json ${field}.${expected.name} must remain within '^${expectedRange[1]}.x', received '${actual ?? 'missing'}'.`,
    );
  }
}

function assertTildeMinorRange(
  dependencies: Readonly<Record<string, string>>,
  expected: ExpoPlatformPackage,
  field: string,
): void {
  const actual = dependencies[expected.name];
  const expectedRange = /^~(\d+)\.(\d+)\.\d+$/u.exec(expected.version);
  const actualRange = typeof actual === 'string' ? /^~(\d+)\.(\d+)\.\d+$/u.exec(actual) : null;
  if (expectedRange === null) {
    throw new Error(`EXPO_PLATFORM ${expected.name} must use a tilde minor range.`);
  }
  if (
    actualRange === null ||
    actualRange[1] !== expectedRange[1] ||
    actualRange[2] !== expectedRange[2]
  ) {
    throw new Error(
      `package.json ${field}.${expected.name} must remain within '~${expectedRange[1]}.${expectedRange[2]}.x', received '${actual ?? 'missing'}'.`,
    );
  }
}

function assertOptionalPeer(
  peerDependenciesMeta: Readonly<Record<string, unknown>>,
  packageName: string,
): void {
  const metadata = asRecord(Reflect.get(peerDependenciesMeta, packageName));
  if (metadata.optional !== true) {
    throw new Error(`package.json peerDependenciesMeta.${packageName}.optional must be true.`);
  }
}

/*** Requires each peer to admit the canonical platform version without raising the supported floor above it. */
function assertPeerRange(
  peerDependencies: Readonly<Record<string, string>>,
  expected: ExpoPlatformPackage,
): void {
  const actual = peerDependencies[expected.name];
  if (actual === undefined || !isSupportedPeerRange(actual, expected.version)) {
    throw new Error(
      `package.json peerDependencies.${expected.name} must be '${expected.version}' or a tilde range within the same minor that it satisfies, received '${actual ?? 'missing'}'.`,
    );
  }
}

function assertVersion(
  dependencies: Readonly<Record<string, string>>,
  expected: ExpoPlatformPackage,
  field: string,
  allowExactPatch = false,
): void {
  const actual = dependencies[expected.name];
  if (
    actual === undefined ||
    !isForwardPlatformPatchRange(actual, expected.version, allowExactPatch)
  ) {
    const requirement = allowExactPatch
      ? `an exact forward patch of '${expected.version}'`
      : `'${expected.version}'`;
    throw new Error(
      `package.json ${field}.${expected.name} must be ${requirement}, received '${actual ?? 'missing'}'.`,
    );
  }
}

function assertMatchingVersion(
  peerDependencies: Readonly<Record<string, string>>,
  devDependencies: Readonly<Record<string, string>>,
  packageName: string,
): void {
  const peerVersion = Reflect.get(peerDependencies, packageName) as unknown;
  const devVersion = Reflect.get(devDependencies, packageName) as unknown;
  if (typeof peerVersion !== 'string' || peerVersion !== devVersion) {
    const actualPeerVersion = typeof peerVersion === 'string' ? peerVersion : 'missing';
    const actualDevVersion = typeof devVersion === 'string' ? devVersion : 'missing';
    throw new Error(
      `package.json peerDependencies.${packageName} and devDependencies.${packageName} must match, received '${actualPeerVersion}' and '${actualDevVersion}'.`,
    );
  }
}

function asRecord(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new TypeError('Expected package.json to contain an object.');
  }
  return value as Record<string, unknown>;
}

function asStringRecord(value: unknown): Record<string, string> {
  const record = asRecord(value);
  for (const [key, entry] of Object.entries(record)) {
    if (typeof entry !== 'string') {
      throw new TypeError(`Expected '${key}' to contain a string.`);
    }
  }
  return record as Record<string, string>;
}

async function run(command: string, args: readonly string[], cwd: string): Promise<void> {
  const process = Bun.spawn([command, ...args], {
    cwd,
    env: { ...Bun.env, CI: '1' },
    stdin: 'inherit',
    stdout: 'inherit',
    stderr: 'inherit',
  });
  const exitCode = await process.exited;
  if (exitCode !== 0) {
    throw new Error(`${command} ${args.join(' ')} exited with code ${exitCode}.`);
  }
}
