import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { EXPO_PLATFORM } from '../src/platform';

import { preparePackedConsumerAsync } from './packedAcceptance/preparePackedConsumerAsync';
import { runCommandAsync } from './packedAcceptance/runCommandAsync';
import { verifyStandalonePackedConsumerAsync } from './packedAcceptance/verifyStandalonePackedConsumerAsync';

const repositoryRoot = path.resolve(import.meta.dir, '..');
const scratchRoot = await mkdtemp(path.join(tmpdir(), 'expo-runtime-headless-platform-'));

try {
  const { candidate, consumerRoot } = await preparePackedConsumerAsync(repositoryRoot, scratchRoot);

  await writeFixtureAsync(consumerRoot, candidate.name, candidate.path);
  await verifyStandalonePackedConsumerAsync(consumerRoot, candidate, 'platform-check.ts');
  await assertHeadlessGraphAsync(consumerRoot);

  console.log('Packed Expo Runtime platform subpath is independently consumable.');
} finally {
  await rm(scratchRoot, { recursive: true, force: true });
}

async function assertHeadlessGraphAsync(consumerRoot: string): Promise<void> {
  const prohibitedPackages = [
    '@ankhorage/permissions',
    '@ankhorage/surface',
    '@ankhorage/zora',
    'expo',
    'expo-camera',
    'expo-router',
    'react',
    'react-native',
  ];
  const graph = await runCommandAsync('bun', ['pm', 'ls', '--all'], consumerRoot, {
    capture: true,
  });
  for (const packageName of prohibitedPackages) {
    const manifestPath = path.join(consumerRoot, 'node_modules', packageName, 'package.json');
    if (await Bun.file(manifestPath).exists()) {
      throw new Error(`Headless platform consumer unexpectedly installed ${packageName}.`);
    }
    if (graph.includes(`${packageName}@`)) {
      throw new Error(`Headless dependency graph unexpectedly contains ${packageName}.`);
    }
  }
  console.log(`Headless installed graph:\n${graph}`);
}

async function writeFixtureAsync(
  consumerRoot: string,
  candidateName: string,
  candidatePath: string,
): Promise<void> {
  const packageJson = {
    name: 'expo-runtime-headless-platform-acceptance',
    version: '0.0.0',
    private: true,
    type: 'module',
    engines: { node: EXPO_PLATFORM.tooling.node.version },
    dependencies: { [candidateName]: `file:${candidatePath}` },
  };
  await Bun.write(
    path.join(consumerRoot, 'package.json'),
    `${JSON.stringify(packageJson, null, 2)}\n`,
  );
  const expected = JSON.stringify({
    sdk: EXPO_PLATFORM.sdk,
    expoVersion: EXPO_PLATFORM.runtime.expo.version,
    cameraVersion: EXPO_PLATFORM.packages.camera.version,
    typescriptVersion: EXPO_PLATFORM.tooling.typescript.version,
  });
  await Bun.write(
    path.join(consumerRoot, 'platform-check.ts'),
    `import { EXPO_PLATFORM } from '@ankhorage/expo-runtime/platform';

const expected = ${expected};
if (EXPO_PLATFORM.sdk !== expected.sdk) throw new Error('Unexpected Expo SDK.');
if (EXPO_PLATFORM.runtime.expo.version !== expected.expoVersion) throw new Error('Unexpected Expo version.');
if (EXPO_PLATFORM.packages.camera.version !== expected.cameraVersion) throw new Error('Unexpected Camera version.');
if (EXPO_PLATFORM.tooling.typescript.version !== expected.typescriptVersion) throw new Error('Unexpected TypeScript version.');
console.log(JSON.stringify(EXPO_PLATFORM));
`,
  );
}
