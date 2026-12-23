import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { preparePackedConsumerAsync } from './packedAcceptance/preparePackedConsumerAsync';
import { runCommandAsync } from './packedAcceptance/runCommandAsync';

const repositoryRoot = path.resolve(import.meta.dir, '..');
const scratchRoot = await mkdtemp(path.join(tmpdir(), 'expo-runtime-authoring-routes-'));

/*** Expectations for the canonical routes are checked against the Templates owner configuration. */
const ROUTE_DELIVERY_SOURCE = `import { mkdir } from 'node:fs/promises';
import path, { dirname } from 'node:path';

import { getExpoAuthoringRouteFiles } from '@ankhorage/expo-runtime/route-delivery';
import { createAnkhAuthoringConfiguration } from '@ankhorage/templates/authoring';

const configuration = createAnkhAuthoringConfiguration({
  screenMetadata: { id: 'screen', name: 'Screen' },
  screenRequirements: {},
  statePaths: {
    screenMetadata: ['authoring', 'screenMetadata'],
    screenRequirements: ['authoring', 'screenRequirements'],
    theme: ['authoring', 'theme'],
  },
  theme: {
    dark: { harmony: 'analogous', primaryColor: '#000000' },
    id: 'default',
    light: { harmony: 'analogous', primaryColor: '#ffffff' },
    name: 'Default',
  },
});
const files = getExpoAuthoringRouteFiles(configuration, {
  componentRegistryExportName: 'runtimeComponentRegistry',
  componentRegistryModuleSpecifier: '../../authoring/runtime',
  manifestModuleSpecifier: '../../authoring/runtime',
});

const readyRouteIds = configuration.routes
  .filter((route) => route.availability === 'manifest-ready')
  .map((route) => route.id);
const canonicalRoutes = [
  { id: 'screen-detail', relativePath: 'ankh/screens/[screenId].tsx' },
  { id: 'theme', relativePath: 'ankh/theme.tsx' },
  { id: 'theme-colors', relativePath: 'ankh/theme/colors.tsx' },
];

if (
  files.length !== readyRouteIds.length ||
  !readyRouteIds.every((id) => files.filter((file) => file.route.id === id).length === 1) ||
  !canonicalRoutes.every((canonical) =>
    files.some(
      (file) => file.route.id === canonical.id && file.relativePath === canonical.relativePath,
    ),
  ) ||
  files[0]?.relativePath !== 'ankh/screens/[screenId].tsx' ||
  !files.every((file) => file.source.includes('@ankhorage/runtime')) ||
  files.some((file) => file.source.includes('studio-authoring'))
) {
  throw new Error('Packed Runtime did not deliver the canonical manifest Authoring routes.');
}

await mkdir(path.join(import.meta.dir, 'app', 'ankh'), { recursive: true });
await Promise.all(files.map(async (file) => {
  const outputPath = path.join(import.meta.dir, 'app', file.relativePath);
  await mkdir(dirname(outputPath), { recursive: true });
  await Bun.write(outputPath, file.source);
}));
`;

try {
  const { candidate, consumerRoot } = await preparePackedConsumerAsync(repositoryRoot, scratchRoot);
  await writeConsumerAsync(consumerRoot, candidate.name, candidate.path);
  await runCommandAsync('bun', ['install'], consumerRoot);
  await runCommandAsync('bun', ['run', 'authoringRouteDelivery.ts'], consumerRoot);
  await runCommandAsync('bunx', ['tsc', '--noEmit', '-p', 'tsconfig.json'], consumerRoot);
  console.log('Packed Authoring route delivery acceptance passed.');
} finally {
  await rm(scratchRoot, { recursive: true, force: true });
}

/*** Install only the packed Runtime candidate and the published Authoring owner package in a fresh consumer. */
async function writeConsumerAsync(
  consumerRoot: string,
  candidateName: string,
  candidatePath: string,
): Promise<void> {
  await mkdir(path.join(consumerRoot, 'app', 'ankh'), { recursive: true });
  await mkdir(path.join(consumerRoot, 'authoring'), { recursive: true });
  await Promise.all([
    writePackageAsync(consumerRoot, candidateName, candidatePath),
    writeRouteDeliveryScriptAsync(consumerRoot),
    writeRuntimeHostAsync(consumerRoot),
    writeTypeScriptConfigAsync(consumerRoot),
  ]);
}

/*** Declare the packed Runtime candidate and published route owners used by the isolated consumer. */
function writePackageAsync(
  consumerRoot: string,
  candidateName: string,
  candidatePath: string,
): Promise<number> {
  return Bun.write(
    path.join(consumerRoot, 'package.json'),
    `${JSON.stringify(
      {
        name: 'expo-runtime-authoring-route-delivery-acceptance',
        version: '0.0.0',
        private: true,
        type: 'module',
        dependencies: {
          [candidateName]: `file:${candidatePath}`,
          '@ankhorage/templates': '^13.15.0',
          '@ankhorage/zora': '^33.7.0',
          react: '19.3.1',
          'react-native': '0.88.2',
        },
        devDependencies: {
          typescript: '~6.0.3',
        },
      },
      null,
      2,
    )}\n`,
  );
}

/*** Materialize the packed public route output inside the fresh consumer application. */
function writeRouteDeliveryScriptAsync(consumerRoot: string): Promise<number> {
  return Bun.write(path.join(consumerRoot, 'authoringRouteDelivery.ts'), ROUTE_DELIVERY_SOURCE);
}

/*** Supply the explicit host-owned Runtime composition required by the generated manifest routes. */
function writeRuntimeHostAsync(consumerRoot: string): Promise<number> {
  return Bun.write(
    path.join(consumerRoot, 'authoring', 'runtime.ts'),
    `import type { AppManifest } from '@ankhorage/contracts';
import { createComponentRegistry } from '@ankhorage/expo-runtime';

export const runtimeComponentRegistry = createComponentRegistry({});
export const runtimeManifest: AppManifest = {
  activeThemeId: 'default',
  infra: { environments: {}, modules: {} },
  metadata: { category: 'utilities_tools', name: 'Authoring', slug: 'authoring', themeId: 'default', version: '1.0.0' },
  navigator: { routes: [], type: 'stack' },
  screens: {},
  settings: { localization: { defaultLocale: 'en', locales: ['en'] } },
  themes: { default: { dark: { harmony: 'analogous', primaryColor: '#000000' }, id: 'default', light: { harmony: 'analogous', primaryColor: '#ffffff' }, name: 'Default' } },
};
`,
  );
}

/*** Configure the consumer compiler to resolve the generated Expo Router route and host port. */
function writeTypeScriptConfigAsync(consumerRoot: string): Promise<number> {
  return Bun.write(
    path.join(consumerRoot, 'tsconfig.json'),
    `${JSON.stringify(
      {
        compilerOptions: {
          jsx: 'react-jsx',
          module: 'ESNext',
          moduleResolution: 'bundler',
          noEmit: true,
          skipLibCheck: true,
          strict: true,
        },
        include: ['app/**/*.tsx', 'authoring/**/*.ts'],
      },
      null,
      2,
    )}\n`,
  );
}
